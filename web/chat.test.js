import assert from 'node:assert/strict'
import {localAnswer as ask} from './assistant.js'
for(const [q,n] of Object.entries({
 '2+2+2+2':8,'multiply 2 plus 2 plus 2 plus 2':8,
 '2 பிளஸ் 2 பிளஸ் 2 பிளஸ் 2':8,'மல்டிப்ளை 2 பிளஸ் 2 பிளஸ் 2 பிளஸ் 2':8,
 '2 x 2 x 2 x 2':16,'௨ × ௨ × ௨':8,'two plus two plus two plus two':8,
 'multiply 2 by 3':6,'2(3+4)':14,'2 + 3 times 4':14,'இரண்டு கூட்டல் இரண்டு':4,
 'subtract 7 from 15':8,'divide 24 by 6':4,'2.5 plus 1.25':3.75,'2 into 3':6,
 '2 plus 2 எவ்வளவு':4,'2 plus (3 times 4)':14,'2^3^2':512
}))assert.equal(ask(q).number,n,q)
assert.equal(ask('ans times 2',[ask('2+2+2+2')]).number,16)
assert.equal(ask('2 divided by 0').number,undefined)
console.log('PASS 20 arithmetic checks')
