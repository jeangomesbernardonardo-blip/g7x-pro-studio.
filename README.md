# G7X PRO Studio

Aplicação web responsiva/PWA para edição de fotos com estética inspirada em câmeras compactas premium. Inclui presets, escolha REALISTA/INFLUENCER, flash automático, prévia e download.

> Projeto independente, não afiliado nem endossado pela Canon.

## Requisitos

- Node.js 20 ou superior
- Uma chave da API da OpenAI com acesso e saldo/faturamento configurados
- Conexão com internet para chamar a API de edição

## Rodar localmente

1. Instale Node.js 20+.
2. Extraia o ZIP e abra a pasta `g7x-pro-studio`.
3. Copie `.env.example` para `.env`.
4. Coloque sua chave em `OPENAI_API_KEY` no `.env`.
5. No terminal, execute:

```bash
npm install
npm start
```

6. Abra `http://localhost:3000`.

Nunca coloque a chave da API em `public/app.js`, HTML, GitHub público ou qualquer código executado no navegador.

## Publicar na internet

Você pode publicar em um serviço que execute aplicações Node.js, como Render ou Railway:

1. Crie um repositório privado no GitHub e envie os arquivos do projeto.
2. Crie um novo serviço Web Node no provedor.
3. Configure o comando de instalação `npm install`.
4. Configure o comando de inicialização `npm start`.
5. Adicione a variável de ambiente `OPENAI_API_KEY` nas configurações privadas do serviço.
6. Publique e teste a URL HTTPS fornecida pelo provedor.

Não use hospedagem apenas estática para este projeto: a rota `/api/edit` precisa executar no servidor e proteger a chave da API.

## Usar como app no iPhone

Depois de publicar com HTTPS:
1. Abra a URL no Safari ou navegador compatível.
2. Use o menu de compartilhamento do iPhone.
3. Escolha "Adicionar à Tela de Início", se disponível.

O PWA mantém a interface básica em cache, mas a edição exige internet e o servidor online.

## Modelo e API

A rota `POST /api/edit` usa o endpoint de edição de imagens da OpenAI e o modelo `gpt-image-2.6-flare`. Consulte a documentação oficial para disponibilidade, formatos, preços e modelos atuais:
https://developers.openai.com/api/reference/resources/images/methods/edit

A API é cobrada separadamente da assinatura ChatGPT. O custo varia conforme modelo, qualidade, tamanho e uso. Verifique os preços atuais antes de disponibilizar o serviço.

## Privacidade e produção

- O upload é mantido em memória pelo servidor e não é gravado intencionalmente em disco por este projeto.
- A imagem é enviada à API da OpenAI para processamento.
- Não existe login, histórico, banco de dados ou galeria persistente nesta versão inicial.
- Adicione política de privacidade, consentimento, autenticação, limites por usuário, rate limiting, proteção contra abuso e monitoramento antes de abrir ao público.
- Configure limites de custo e monitore o consumo da API.
- O prompt pede preservação de identidade, mas edição generativa não garante fidelidade facial/corporal perfeita.
- Não publique fotos de terceiros sem autorização.

## Estrutura

```text
g7x-pro-studio/
├── server.mjs
├── package.json
├── .env.example
├── GPT-CONFIGURACAO.md
├── README.md
└── public/
    ├── index.html
    ├── styles.css
    ├── app.js
    ├── manifest.webmanifest
    ├── sw.js
    └── icon.svg
```

## Próximas melhorias recomendadas

- Login e contas de usuário.
- Limite de edições por plano.
- Comparador antes/depois com slider.
- Histórico privado com opção de apagar.
- Processamento em fila e feedback de progresso.
- Painel administrativo e controle de custos.
- Checkout e planos pagos, se o projeto virar produto comercial.
