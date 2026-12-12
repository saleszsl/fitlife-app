# FitLife — App Mobile de Alimentação, Treinos com Vídeos e Progresso

Aplicativo mobile criado em **React Native + Expo (TypeScript)** com armazenamento **100% local (`AsyncStorage`)**, ideal para uso pessoal offline na academia ou em casa.

## Funcionalidades

- **Início (Dashboard):** streak de consistência, meta semanal (Seg–Dom), anel de calorias e macros (com ajuste automático nos dias de treino), controle de hidratação com atalhos rápidos e metas editáveis.
- **Treinos Inteligentes + Vídeos:**
  - Gerador de treinos personalizado por objetivo (Hipertrofia, Emagrecimento, Resistência, Manutenção), nível, local (Academia ou Em Casa) e frequência (3x, 4x ou 5x/semana).
  - **Player de Vídeo de Execução** em português para cada exercício + **Guia Animado Biomecânico 100% Offline** com controle de velocidade (0.5x / 1x), passo a passo e erros comuns a evitar.
  - Registro de cargas e repetições por série, alertas automáticos de **progressão de carga**, recordes pessoais (PRs), troca inteligente de exercício e **timer de descanso integrado** que inicia automaticamente ao marcar uma série concluída.
- **Diário Alimentar:** registro por refeição (Café da Manhã, Almoço, Lanche, Jantar), base com 44+ alimentos brasileiros do dia a dia com multiplicador de porções e opção de alimento manual.
- **Receitas Fit:** 16 receitas brasileiras filtráveis por tipo de refeição e objetivo (Alta Proteína, Rápida, Low Carb, Econômica), favoritos, checklist de ingredientes e adição com 1 toque ao diário.
- **Progresso:** resumo semanal, gráfico SVG de evolução do peso, histórico de medidas corporais, **galeria privada de fotos de progresso** com comparador Antes/Depois, PRs e histórico de treinos.

## Como rodar no celular

```bash
cd fitlife-app
npm install
npx expo start
```

Escaneie o QR Code com o aplicativo **Expo Go** (Android ou iOS).

Para abrir no navegador:

```bash
npm run web
```
