# 3D Assets Finder

Describe a 3D asset in one sentence, then compare results by software (UE / 3ds Max / Blender), quality and price. The interface is available in English and Chinese.

## Getting started

Requires Node.js 22.9 or later.

1. Run `npm install`.
2. Set up Claude access: run `ant auth login`, or copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Skip this if the key is already set on your system.
3. Run `npm start` and open http://localhost:5173.

Searches use your Claude account. Pick the model under the search box: Claude Haiku 5.5 (default, roughly $0.07 a search in testing) or Claude Opus 5.5 (more accurate, roughly $0.50).

## Where results come from

- **Read directly:** Sketchfab, BlenderKit, Poly Haven, 3dsky, Aigei
- **Claude web search:** a fixed list of English sites (such as Fab and CGTrader) and Chinese sites (such as Om, Znzmo and CGModel)
- **Taobao:** does not allow automated access. Paste a results page into the app, or set the official affiliate API keys (that integration is untested).

## Scoring

- **Software:** native 100, importable 70, unknown 35, unsupported 0
- **Quality:** based only on ratings, likes, downloads, texture size and review status given by the source. No data means no score.
- **Price:** cheaper is better. USD is converted at the fixed rate set in `.env`.
- **Match:** rated by Claude from titles and tags. It does not look at images.

## Tests

Run `npm test`.
