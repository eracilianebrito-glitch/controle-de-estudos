# Como colocar no ar (melhor fazer pelo computador)

## Firebase (console.firebase.google.com)
1. Crie um projeto.
2. Authentication > Método de login > ative "E-mail/senha". Em Usuários, adicione você e seu filho (e-mail e senha).
3. Configurações do projeto > Seus apps > ícone Web `</>`. Copie os valores para `firebase-config.js`.
4. Configurações > Cloud Messaging > Certificados push da Web > Gerar par de chaves. Cole em `vapidKey`.
5. Firestore Database > Criar (modo produção). Na aba Regras, cole `firestore.rules` trocando os 2 e-mails e publique.

## GitHub
6. Crie um repositório público e envie todos os arquivos (Add file > Upload files).
7. A pasta `.github` costuma ficar oculta. Se não subir: Add file > Create new file, digite o nome `.github/workflows/notificar.yml` e cole o conteúdo.
8. Settings > Pages > Deploy from a branch > main / (root). O link do app aparece ali.

## Avisos automáticos
9. Firebase > Configurações > Contas de serviço > Gerar nova chave privada (baixa um .json).
10. GitHub > Settings > Secrets and variables > Actions > New repository secret. Nome `FIREBASE_KEY`, valor = conteúdo inteiro do .json.
**Nunca envie esse .json para o repositório.** Ele dá acesso total ao seu projeto.

## No celular
- Android: abra o link no Chrome > menu > Instalar app.
- iPhone (iOS 16.4+): abra no Safari > Compartilhar > Adicionar à Tela de Início.
- Abra o app instalado, entre e toque em "Ativar avisos" (nos dois celulares).
- Teste: cadastre uma prova para amanhã e em GitHub > Actions > Avisos de prova > Run workflow.

Avisos saem 3 dias antes, 1 dia antes e no dia, por volta das 18h (o GitHub pode atrasar um pouco).
Se o repositório ficar 60 dias sem alterações, o GitHub pausa o agendamento; reative na aba Actions.
