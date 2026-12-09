from datetime import datetime, timedelta, timezone
from uuid import uuid4
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from app.config import settings

hasher = PasswordHasher()


def hash_senha(senha):
    return hasher.hash(senha)


def verificar_senha(senha, hash_):
    try:
        if hash_.startswith(('$2a$', '$2b$', '$2y$')):
            import bcrypt
            return bcrypt.checkpw(senha.encode(), hash_.encode())
        return hasher.verify(hash_, senha)
    except (VerificationError, InvalidHashError, ValueError):
        return False


def emitir_token(id_usuario):
    agora = datetime.now(timezone.utc)
    exp = agora + timedelta(minutes=settings.JWT_MINUTES)
    claims = {'sub': str(id_usuario), 'role': settings.JWT_ROLE,
              'iat': int(agora.timestamp()), 'exp': int(exp.timestamp()), 'jti': str(uuid4())}
    return jwt.encode(claims, settings.JWT_SECRET.get_secret_value(), algorithm='HS256'), claims


def decodificar_token(token):
    claims = jwt.decode(token, settings.JWT_SECRET.get_secret_value(), algorithms=['HS256'],
                        options={'require': ['sub', 'role', 'iat', 'exp', 'jti']})
    if claims['role'] != settings.JWT_ROLE or not claims['sub'].isdigit():
        raise jwt.InvalidTokenError('Claims inválidas')
    return claims
