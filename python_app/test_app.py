import tempfile
import unittest
from pathlib import Path
from io import BytesIO
from unittest.mock import patch

from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
import app


def pdf():
    writer = PdfWriter()
    for text in ['Experiment overview', 'Turbine efficiency reached 94 percent']:
        page = writer.add_blank_page(width=400, height=400)
        font = DictionaryObject({NameObject('/Type'): NameObject('/Font'),
                                 NameObject('/Subtype'): NameObject('/Type1'),
                                 NameObject('/BaseFont'): NameObject('/Helvetica')})
        page[NameObject('/Resources')] = DictionaryObject({
            NameObject('/Font'): DictionaryObject({NameObject('/F1'): font})})
        stream = DecodedStreamObject()
        stream.set_data(f'BT /F1 12 Tf 30 300 Td ({text}) Tj ET'.encode())
        page[NameObject('/Contents')] = writer._add_object(stream)
    out = BytesIO()
    writer.write(out)
    return out.getvalue()


class Workspace(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.enterContext(patch.object(app, 'ROOT', Path(folder.name)))
        self.client = TestClient(app.app, base_url='http://localhost', headers={'X-Nexus': 'local'})

    def test_workflow(self):
        c = self.client
        data = pdf()
        key = c.put('/library?name=test.pdf', content=data).json()['id']
        self.assertEqual(c.put('/library?name=copy.pdf', content=data).status_code, 409)
        self.assertEqual(c.get('/library').json()['docs'][0]['pages'], 2)
        hit = c.get('/search?q=turbine').json()['hits'][0]
        self.assertEqual(hit['page'], 2)
        self.assertIn('94', c.get(f'/page/{key}/2').json()['text'])
        self.assertFalse(c.get('/search?q=unknown').json()['hits'])
        self.assertFalse(c.get('/search?q=turbine&doc=other').json()['hits'])
        c.delete('/library/' + key)
        self.assertFalse(c.get('/search?q=turbine').json()['hits'])

    def test_invalid(self):
        self.assertEqual(self.client.put('/library?name=x', content=b'bad').status_code, 422)
        self.assertEqual(self.client.get('/search?q=the').status_code, 422)
        self.assertEqual(self.client.delete('/library/x', headers={'X-Nexus': ''}).status_code, 403)

    def test_model_offline(self):
        self.client.put('/library?name=test.pdf', content=pdf())
        with patch.object(app, 'MODEL', 'test'), patch.object(app.httpx.Client, 'post', side_effect=app.httpx.ConnectError('offline')):
            response = self.client.get('/search?q=turbine&ai=true').json()
            self.assertIn('unavailable', response['answer'])
            self.assertTrue(response['hits'])
