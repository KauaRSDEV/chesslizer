# Chesslizer

App Android que acompanha uma partida de xadrez jogada num tabuleiro de verdade. A câmera do celular lê as peças, o app anota cada lance, dá uma nota para ele e revisa a partida no fim. Há também um app para Linux, ligado ao celular pelo Wi-Fi.

Tudo roda no aparelho, sem conta e sem internet.

![Revisão de uma partida no computador](docs/revisao.png)

## O que ele faz

- Acha o tabuleiro e o lado das brancas sozinho e lê os lances pela câmera, inclusive roque, en passant e promoção.
- Joga contra você com a [Maia-3](https://github.com/CSSLab/maia-platform-frontend), que imita jogadores humanos de 250 a 2450 de rating. Acima disso, quem joga é o Stockfish.
- Revisa a partida com o Stockfish: nota de cada lance, precisão, momentos decisivos e um resumo escrito.
- Guarda o histórico, com filtros, evolução da precisão e aberturas. Aceita partidas em PGN.
- Tem lições, puzzles e um mentor que explica os lances. Na tela, as peças se arrastam com o dedo.
- No computador, mostra a câmera ao vivo e usa o Stockfish completo. As peças se arrastam com o mouse nas partidas, lições e puzzles. Dá para traçar setas, marcar casas e deixar pré-jogadas prontas contra o bot.

## Como construir

Precisa de Linux (testado no Zorin OS 18), Node 20 ou mais novo e das ferramentas do Android que vêm nos pacotes do Ubuntu. O `prepara.sh` diz o que falta instalar.

```
bash prepara.sh     # dependências, Electron, rede do Stockfish e arquivos gerados
npm run apk         # Chesslizer.apk
npm run deb         # chesslizer_<versão>_amd64.deb
npm test            # regras do seguidor de lances
```

O app Android precisa de uma chave de assinatura sua. Ela não fica no repositório. Para criar uma, troque `SUASENHA` nos dois comandos:

```
keytool -genkeypair -keystore apk/chave.jks -alias chesslizer -keyalg RSA -keysize 2048 -validity 10000 -storepass SUASENHA -dname "CN=Chesslizer"
echo 'SUASENHA' > apk/senha.txt
```

O mapa do código, as decisões e os testes estão no [CLAUDE.md](CLAUDE.md).

## O que não está aqui

- As gravações reais usadas para treinar e testar a leitura da câmera. Elas mostram a casa de quem joga. Os testes marcados com * no `CLAUDE.md` dependem delas.
- A chave de assinatura e os instaladores prontos.

## Licença

O Chesslizer usa a [AGPLv3](LICENSE). Você pode usar, mudar e distribuir o app. Se distribuir uma versão sua, ou oferecer uma pela rede, precisa liberar o código dela com a mesma licença.

O que vem junto tem licença própria:

| Parte | Licença |
|---|---|
| Stockfish 19 (`pcapp/motor/`, código na tag [`sf_19`](https://github.com/official-stockfish/Stockfish/tree/sf_19)) | GPLv3 |
| Maia-3 (`maia/`) | AGPLv3 |
| Puzzles e nomes de aberturas do Lichess | CC0 |
| Fontes Grenze e Grenze Gotisch | OFL |
| three.js e chess.js | MIT e BSD-2-Clause |
