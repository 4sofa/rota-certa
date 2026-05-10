# Rota Certa

Projeto experimental de comparador de viagens criado para estudar integração com APIs de voos, requisições HTTP, backend proxy e consumo de dados no frontend.

O app simula um comparador com busca por origem, destino, datas, viajantes, faixa de valor e preferências. A interface mostra voos, estadias, melhores combinações, favoritos e alertas locais. O objetivo principal é aprendizado, não uso comercial em produção.

## O que aprendi/testei

- Estrutura de um app React + Vite.
- Backend Node/Express como proxy para proteger chaves de API.
- Fluxo de requisição do frontend para `/api/travel/search`.
- Adaptação de respostas externas para um formato interno.
- Fallback local quando credenciais externas não existem.
- Cálculo de médias, menor preço, custo total estimado e ranking simples.
- Persistência local de favoritos e alertas usando `localStorage`.

## Rodar localmente

```bash
npm install
npm run dev
```

O comando inicia:

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8787`

## Configuração opcional

Copie `.env.example` para `.env` e preencha apenas se quiser testar provedores reais:

```bash
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
BOOKING_AFFILIATE_ID=
BOOKING_API_TOKEN=
```

Sem essas credenciais, o projeto continua funcionando com dados simulados.

## Scripts

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

## Segurança

O arquivo `.gitignore` impede o envio de `.env`, logs, build, `node_modules` e artefatos locais. Não coloque chaves reais no código fonte.
