import os
import unittest
from datetime import datetime, timezone
os.environ.update(APP_NAME='Test', APP_VERSION='1', DB_HOST='localhost', DB_PORT='5432', DB_NAME='test', DB_USER='test', DB_PASSWORD='test', JWT_SECRET='test-secret-'*4)
import jwt
from app.security import emitir_token, decodificar_token, hash_senha, verificar_senha
from app.config import settings

class SecurityTest(unittest.TestCase):
    def test_token(self):
        token, claims = emitir_token(42)
        self.assertEqual(decodificar_token(token), claims)
        self.assertEqual(claims['role'], 'web_authenticated')
        self.assertEqual(claims['sub'], '42')
    def test_role_invalida(self):
        _, claims = emitir_token(42)
        claims['role'] = 'postgres'
        token = jwt.encode(claims, settings.JWT_SECRET.get_secret_value(), algorithm='HS256')
        with self.assertRaises(jwt.InvalidTokenError): decodificar_token(token)
    def test_expirado(self):
        _, claims = emitir_token(42)
        claims['exp'] = int(datetime.now(timezone.utc).timestamp())-1
        token = jwt.encode(claims, settings.JWT_SECRET.get_secret_value(), algorithm='HS256')
        with self.assertRaises(jwt.InvalidTokenError): decodificar_token(token)
    def test_assinatura(self):
        _, claims = emitir_token(42)
        token = jwt.encode(claims, 'another-secret-'*4, algorithm='HS256')
        with self.assertRaises(jwt.InvalidTokenError): decodificar_token(token)
    def test_senha(self):
        h = hash_senha('senha-forte-123')
        self.assertTrue(verificar_senha('senha-forte-123', h))
        self.assertFalse(verificar_senha('errada', h))
