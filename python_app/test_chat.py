import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import app


class ChatTest(unittest.TestCase):
    def test_chat_is_local(self):
        with TestClient(app.app, base_url='http://localhost') as c:
            with patch.object(app,'MODEL','qwen3:1.7b'), patch.object(app.httpx,'Client') as mock:
                post=mock.return_value.__enter__.return_value.post
                post.return_value.raise_for_status.return_value.json.return_value={'message':{'content':'Local reply'}}
                data={'question':'Next?', 'turns':[['Hello','Hi']]}
                self.assertEqual(c.post('/chat',json=data).status_code,403)
                res=c.post('/chat',json=data,headers={'x-nexus':'local'})
                self.assertEqual(res.json()['answer'],'Local reply')
                self.assertEqual(post.call_args.args[0],'http://127.0.0.1:11434/api/chat')
                self.assertEqual(len(post.call_args.kwargs['json']['messages']),4)
