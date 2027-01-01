// Resource budgets are local choices. No device fingerprint or prompt is uploaded.
const budgets = {
  light:    { context: 1536, output: 192, threads: 2, docs: 6, chars: 800000 },
  balanced: { context: 3072, output: 384, threads: 4, docs: 16, chars: 2400000 },
  extended: { context: 6144, output: 768, threads: 8, docs: 32, chars: 4800000 }
}

export function capabilities(host = globalThis) {
  const n = host.navigator || {}
  return {
    cores: Math.max(1, Math.floor(Number(n.hardwareConcurrency) || 1)),
    memory: Number(n.deviceMemory) || 0,
    shared: !!host.crossOriginIsolated && typeof host.SharedArrayBuffer === 'function',
    wasm: typeof host.WebAssembly?.compile === 'function',
    gpu: !!n.gpu && typeof host.WebAssembly?.Suspending === 'function'
  }
}

export function plan(device, requested = 'auto', gpu = false) {
  const {cores, memory, shared} = device
  let name = 'balanced'
  if (cores <= 2 || (memory && memory <= 2)) name = 'light'
  else if (cores >= 8 && memory >= 8) name = 'extended'
  if (Object.hasOwn(budgets, requested)) name = requested
  const budget = budgets[name]
  return {
    ...budget, name,
    threads: shared ? Math.max(1, Math.min(cores - 1, budget.threads)) : 1,
    gpu: !!(gpu && device.gpu && name !== 'light')
  }
}

export async function openModel(create, file, profile) {
  const attempts = [profile]
  if (profile.gpu) attempts.push({...profile, gpu:false})
  if (profile.name !== 'light' || profile.threads > 1)
    attempts.push({...budgets.light, name:'light', gpu:false, threads:1})
  for (const attempt of attempts) {
    let instance
    try {
      instance = create()
      instance.setCompat(null)
      await instance.loadModel([file], {
        n_threads: attempt.threads, n_ctx: attempt.context, n_gpu_layers: attempt.gpu ? 99999 : 0
      })
      const limit = instance.getModelMetadata().hparams.nCtxTrain || attempt.context
      return {
        instance, settings: {...attempt, context:Math.min(limit,attempt.context),
          threads:instance.getNumThreads(), fallback:attempt !== profile}
      }
    } catch {
      if (instance) try { await instance.exit() } catch {}
    }
  }
  throw Error('Model could not start. Try a smaller GGUF chat model or switch to Nexus Lite.')
}

// Reserve space for template formatting. Never truncate the current question.
export async function fitConversation(instance, settings, system, question, history, signal) {
  const messages = [system, {role:'user',content:question}]
  const count = async text => {
    signal.throwIfAborted()
    const ids = await instance.tokenize(text)
    signal.throwIfAborted()
    return ids.length
  }
  let available = settings.context - 160 - await count(system.content) - await count(question)
  if (available < 64) throw Error('This question is too long for this model. Shorten it or load a larger context.')
  const maxTokens = Math.min(settings.output,available)
  available -= maxTokens
  for (const turn of history.slice(-12).reverse()) {
    if (available < 34) break
    const size = 32 + await count(turn.q) + await count(turn.text)
    if (size > available) break
    messages.splice(1,0,{role:'user',content:turn.q},{role:'assistant',content:turn.text})
    available -= size
  }
  return {messages,maxTokens}
}
