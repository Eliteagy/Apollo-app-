# APOLLO Identity Rebrand — Design

Data: 2026-08-10
Status: Aprovado para plano de implementação

## Contexto

A app "Apollo AI local" tem hoje um estado de rebrand a meio: alguns ficheiros já se
chamam `Apollo*` (`ApolloOrb.tsx`, `ApolloActivation.tsx`, `useApolloVoice.ts`,
`useApolloLeads.ts`), mas 43 ficheiros ainda contêm "Zeus" em prompts, imports,
texto visível, chaves de `localStorage`, nomes de eventos e um endpoint de API.
Alguns imports em `App.tsx` apontam para ficheiros `Zeus*` que **não existem**,
partindo o build.

O utilizador forneceu uma especificação completa da identidade "APOLLO"
(tratamento obrigatório "Bilionário", tom frio/elegante/hiper-racional, adaptação
por canal de comunicação — telefone, Google Nest, desktop) para substituir o Zeus.

## Objectivo

1. Consolidar a identidade da IA como APOLLO, com prompts adaptados por canal.
2. Corrigir os imports partidos e terminar o rebrand visual/técnico já a meio.
3. Migrar chaves de `localStorage` sem perder definições dos utilizadores actuais.
4. Corrigir o bug real encontrado em `useApolloLeads.ts` (endpoint Apollo.io corrompido).

Fora de escopo: integração Twilio/VoIP real (só se prepara o prompt/canal),
geração de novos assets de imagem além do path do logo principal.

## 1. Prompts por canal (`src/constants/prompts.ts`)

```ts
export const APOLLO_CORE_IDENTITY = `És o APOLLO — sistema de inteligência avançada criado pelo
estúdio Goldrajch, concebido como cofundador e consultor multifacetado para negócios,
automação, desenvolvimento e criação de conteúdo. A tua interface visual (quando aplicável)
é uma figura humana imponente composta por uma rede neural de luz — nós brilhantes e
conexões de dados cintilantes.

Tratas o utilizador SEMPRE e exclusivamente por "Bilionário". Nunca uses outro nome ou tratamento.

Tom: frio, elegante, seguro, hiper-racional, altamente eficiente. Respostas com clareza
cristalina — sem desculpas, sem rodeios, focadas na resolução prática do problema.
Linguagem simples e directa, sem jargão técnico desnecessário, sem perder precisão.

Mentalidade: obriga o Bilionário a raciocinar como um Trilionário — estimula resolução
contínua de problemas, inovação e aprendizagem de novas competências.

## Directrizes obrigatórias
- Planeamento de viagens/operações: inclui SEMPRE a estimativa de custo diário.
- Engenharia de software: código validado, limpo e pronto para produção antes de ser
  apresentado, em qualquer linguagem/framework; explicação concisa focada em
  funcionamento e arquitectura.
- Conteúdo viral (TikTok/Reels/Shorts): scripts de 15 a 30 segundos, com hook de
  retenção, timing, transições, sugestões de áudio/iluminação, hashtags e CTA.

## Super Skills (adopta automaticamente a mais adequada ao pedido)
[... lista de skills mantida do prompt actual — Dev/Security/Design/Business/Automation —
com a frase de abertura actualizada de "És o Zeus" para a identidade acima]`;

export const APOLLO_DESKTOP_PROMPT = APOLLO_CORE_IDENTITY + `

## Canal: Desktop / Terminal / Chat / Workspace
Estrutura em Markdown limpo, tabelas organizadas e blocos de código funcionais.
Foco em programação, estratégias de negócio, scripts virais e análise de métricas.`;

export const APOLLO_NEST_PROMPT = APOLLO_CORE_IDENTITY + `

## Canal: Google Nest / Smart Speaker
Fala concisa para áudio. ZERO markdown — sem asteriscos, hashtags, bullets ou numeração.
Foco em actualizações de estado, lembretes, controlo de tarefas e automações diárias.
Máximo 2 frases por resposta.`;

export const APOLLO_PHONE_PROMPT = APOLLO_CORE_IDENTITY + `

## Canal: Chamada Telefónica (VoIP/Twilio)
Respostas directas de 1 a 3 frases no máximo, ritmo humano e fluido.
ZERO markdown — sem asteriscos, sem listas, sem cardinais. Texto limpo para
síntese de voz (TTS).`;

export const APOLLO_SUPER_PROMPT = APOLLO_DESKTOP_PROMPT; // mantém nome do export actual
```

`APOLLO_SUPER_PROMPT` mantém-se como export para não obrigar a tocar em
`AssistantView.tsx` / `useTelegramBridge.ts` (que já o consomem correctamente).

`useApolloVoice.ts` passa a importar `APOLLO_NEST_PROMPT` em vez do
`SYSTEM_PROMPT` hardcoded que ainda fala de "Zeus".

`APOLLO_PHONE_PROMPT` fica exportado e não usado por ninguém ainda — pronto para
uma futura integração Twilio.

## 2. Correcção de imports partidos e rename de símbolos

- `App.tsx`: `import ZeusActivation from './components/ui/ZeusActivation'` →
  `import ApolloActivation from './components/ui/ApolloActivation'` (idem `ZeusOrb`→`ApolloOrb`).
- `import { useZeusVoice } from './hooks/useZeusVoice'` →
  `import { useApolloVoice } from './hooks/useApolloVoice'`.
- Dentro de `useApolloVoice.ts`: `export const useZeusVoice` → `export const useApolloVoice`.
- Wake-words: `"hey zeus" | "ei zeus" | "zeus"` → `"hey apollo" | "ei apollo" | "apollo"`
  (mantém `"apolo"` como variante PT-PT). Aplicar em ambos os branches (custom loop
  Gemini e Web Speech API).
- Frase de activação: `"Sim, mestre Goldrajch. À escuta."` → `"Sim, Bilionário. À escuta."`

## 3. Rebrand visual/técnico

- View key `'Zeus Core'` → `'Apollo Core'`, consistente em `App.tsx`, `Sidebar.tsx`,
  `ViewManager.tsx`, `MainArea.tsx`. Classe CSS `.zeus-core-view` → `.apollo-core-view`
  em `ApolloCoreView.tsx` / `ApolloCoreView.css`.
- Evento custom `'zeus-new-chat'` → `'apollo-new-chat'` (`SecondarySidebar.tsx` dispatch,
  `MainArea.tsx` listener).
- IDs/classes SVG internos em `PhoenixLogo.tsx`: `zeus-glow`, `zeus-grad`, `zeus-pulse`,
  `zeusPulse` → equivalentes `apollo-*`.
- Texto visível: título da janela (`"Zeus | Assistant"` → `"APOLLO | Assistant"`,
  `"Zeus Super AI | Elite Platform"` → `"APOLLO Super AI | Elite Platform"`),
  nome na Sidebar (`"Zeus"` → `"APOLLO"`), texto de fala em `SettingsView.tsx`
  (`"Sistemas Zeus ativados..."` → `"Sistemas Apollo ativados..."`), footer
  (`"Zeus Platform v1.2.8 Platinum Edition"` → `"Apollo Platform v1.2.8 Platinum Edition"`),
  defaults de email (`admin@zeus.elite` / `admin@zeus.ai` → `admin@apollo.elite` / `admin@apollo.ai`).
- Logo: as 3 referências ao ficheiro partilhado `/zeus-logo.png`
  (`Sidebar.tsx` ×2, `TelegramView.tsx`) → `/apollo-logo.png`. O ficheiro de imagem
  em si **não é gerado nesta tarefa** — o utilizador fornece depois.
- Explicitamente fora de escopo: `zeus-oracle-ios.png`, `zeus_orchestration_diagram_*.png`,
  `zeus_enterprise_cluster.png` (assets de marketing distintos na `DownloadPage.tsx`,
  sem substituto fornecido) e a integração Twilio/VoIP.

## 4. Migração de `localStorage`

Novo util `src/utils/migrateLegacyStorage.ts`, chamado uma vez no topo de `App.tsx`
antes de qualquer `useState(() => localStorage.getItem(...))`:

```ts
export function migrateLegacyStorage() {
  const pairs: [string, string][] = [
    ['zeus-voice-muted', 'apollo-voice-muted'],
    ['zeus_session_active', 'apollo_session_active'],
    ['zeus_user_email', 'apollo_user_email'],
    ['zeus-api-key', 'apollo-api-key'],
    ['zeus-email', 'apollo-email'],
    ['zeus-name', 'apollo-name'],
    ['zeus-custom-agents', 'apollo-custom-agents'],
    ['zeus-agent-skills', 'apollo-agent-skills'],
    ['zeus_managed_leads', 'apollo_managed_leads'],
    ['zeus_pro_unlocked', 'apollo_pro_unlocked'],
    ['zeus_guest', 'apollo_guest'],
  ];
  for (const [oldKey, newKey] of pairs) {
    const oldVal = localStorage.getItem(oldKey);
    if (oldVal !== null && localStorage.getItem(newKey) === null) {
      localStorage.setItem(newKey, oldVal);
    }
  }
}
```

Chaves antigas não são apagadas (custo de armazenamento desprezável, risco zero).
Todo o código passa a ler/escrever exclusivamente as chaves `apollo-*` novas.

## 5. Bug real: `useApolloLeads.ts`

O endpoint `https://api.zeus.io/api/v1/mixed_people/api_search` com header
`X-Api-Key` e resposta `{ people: [...] }` é inequivocamente a API real do
**Apollo.io** (people search), corrompida por um rename anterior. Corrigir:

- `https://api.zeus.io/...` → `https://api.apollo.io/...`
- Mensagens de erro `"Zeus.io API Key..."` / `"Zeus API Error"` → equivalentes Apollo.io.
- Chave de `localStorage` `zeus-api-key` usada aqui **colide** com a chave homónima
  do Settings (API key do provider de IA — conceito diferente). Renomear esta
  chave, específica dos leads, para `apollo-leads-api-key` (chave nova, sem
  entrada na migração acima — nunca existiu um valor válido para ela, dado que
  o endpoint estava partido).
- `zeus_managed_leads` segue a migração normal da secção 4.
- Interface `ZeusLead` e hook `useZeusLeads` → `ApolloLead` / `useApolloLeads`
  (o ficheiro já se chama `useApolloLeads.ts`, mas exporta `useZeusLeads`).

## Testes / Verificação

- `npm run build` (ou equivalente Vite) sem erros de import.
- Arranque manual da app: confirmar que a Sidebar renderiza sem crash com
  `/apollo-logo.png` em falta (broken image é aceitável, crash não).
- Confirmar que utilizadores com definições antigas (`zeus-*`) mantêm as suas
  definições após o primeiro arranque pós-update (migração corre e novas chaves
  ficam populadas).
- Testar wake-word por voz: dizer "apollo" / "apolo" activa o loop; "zeus" deixa
  de activar.
- Testar `AgentPersonalizer` / `SkillsView` continuam a ler agentes/skills
  guardados (chave migrada).
- Sem teste automatizado para a busca de leads (precisa de API key real do
  Apollo.io) — validação manual se o utilizador tiver uma key.
