# o GitHub de mentira dos testes da nuvem
import base64
import gzip
import hashlib
import json

CHAVE = 'github_pat_' + 'a1B2' * 12


class GitHub:
    """o pedaço da API que o app usa, com a recusa de quem grava por cima de uma versão que não leu"""
    def __init__(s):
        s.b = None
        s.privado = s.existe = s.escreve = s.no_ar = True
        s.grava = s.le = s.recusa = 0
        s.fora = []
        s.antes = None

    @property
    def sha(s):
        return hashlib.sha1(s.b).hexdigest()

    def dados(s):
        return json.loads(gzip.decompress(s.b)) if s.b else None

    def __call__(s, r):
        q = r.request
        cab = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, if-none-match, x-github-api-version, content-type',
               'access-control-allow-methods': 'GET, PUT', 'access-control-expose-headers': 'ETag, X-RateLimit-Remaining'}

        def diz(n, x=None, **h):
            r.fulfill(status=n, headers={**cab, **h}, content_type='application/json', body='' if x is None else json.dumps(x))
        if not s.no_ar:
            return r.abort()
        if q.method == 'OPTIONS':
            return diz(204)
        c = q.url.split('api.github.com', 1)[1]
        s.fora.append(q.url)
        if q.headers.get('authorization') != 'Bearer ' + CHAVE:
            return diz(401, {})
        if c == '/user':
            return diz(200, {'login': 'fulana'})
        if c == '/repos/fulana/chesslizer-progresso':
            return diz(200, {'private': s.privado}) if s.existe else diz(404, {})
        if '/git/blobs/' in c:
            return diz(200, {'content': base64.encodebytes(s.b).decode()})
        assert c == '/repos/fulana/chesslizer-progresso/contents/progresso.json.gz', c
        if q.method == 'GET':
            s.le += 1
            if not s.b:
                return diz(404, {})
            e = 'W/"' + s.sha + '"'
            if q.headers.get('if-none-match') == e:
                return diz(304, None, etag=e)
            grande = len(s.b) > 1e6
            return diz(200, {'sha': s.sha, 'content': '' if grande else base64.encodebytes(s.b).decode()}, etag=e)
        if not s.escreve:
            return diz(403, {})
        if s.antes:
            f, s.antes = s.antes, None
            f()
        x = q.post_data_json
        if x.get('sha') != (s.sha if s.b else None):
            s.recusa += 1
            return diz(409 if x.get('sha') else 422, {})
        s.b = base64.b64decode(x['content'])
        s.grava += 1
        diz(200, {'content': {'sha': s.sha}})
