# LBI Painel (Local + Host) — Node + SQLite

Este projeto roda o seu painel **localmente** e salva o "banco" em um arquivo SQLite (`data/lbi.sqlite`).

A UI continua igual (HTML/CSS/JS), mas agora:
- Quando você abrir em `http://localhost:3000`, o painel **sincroniza automaticamente** com o banco SQLite.
- Seus dados deixam de depender do navegador/`localStorage` de cada origem.

## Como rodar no Windows (local)

1) Instale o Node.js (LTS).

2) Abra o CMD/PowerShell na pasta do projeto e rode:

```bash
npm install
npm start
```

3) Abra no navegador:

```
http://localhost:3000
```

## Onde fica o banco

- Arquivo SQLite: `data/lbi.sqlite`

Faça backup copiando esse arquivo.

## Exportar / Importar (batch)

- Exportar tudo (JSON com chaves `lbi_*`):
  - Abra no navegador: `http://localhost:3000/api/kv/export`

- Importar tudo (POST JSON):

```bash
curl -X POST http://localhost:3000/api/kv/import \
  -H "Content-Type: application/json" \
  -d @seu-arquivo.json
```

> O JSON deve ser no formato `{ "lbi_events": "...string...", ... }`.
> Cada valor é a **string** que o painel guarda no localStorage (JSON serializado).

## Hospedagem

Quando você contratar um host, você sobe:
- o `server.js` (Node)
- a pasta `public/`
- e garante persistência do arquivo `data/lbi.sqlite` (ou troca por Postgres depois).
