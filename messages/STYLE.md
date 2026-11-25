# Spanish style guide

Every Spanish message in `messages/es/` follows this guide. English messages in `messages/en/` keep the copy rules in `AGENTS.md`.

## Register

- Castilian Spanish from Spain.
- Address the reader as *tú*, never *usted*: "Guarda los cambios", "Tu newsletter".

## Case and length

- Sentence case: only the first word of a title or a button is capitalized ("Nueva campaña", not "Nueva Campaña").
- Short, plain copy, as `AGENTS.md` asks. Don't explain what's obvious.

## Glossary

| English | Spanish |
|---|---|
| Newsletter | la newsletter (kept in English) |
| email | el email (kept) |
| dashboard | dashboard (kept) |
| campaign | campaña |
| issue | número |
| contact | contacto |
| subscriber | suscriptor |
| draft | borrador |
| schedule | programar |
| send | enviar |
| sent | enviada |
| unsubscribe | darse de baja |
| bounce | rebote |
| complaint | queja de spam |
| domain | dominio |
| sender | remitente |
| API key | clave de API |
| sign in | iniciar sesión |
| settings | ajustes |
| overview | resumen |
| open rate | tasa de apertura |
| click | clic |

## Spain vocabulary

- móvil, not celular.
- ordenador, not computadora.

## Placeholders

- ICU message syntax, never string concatenation: `{count, plural, one {# contacto} other {# contactos}}`.
- Spanish leaves 4-digit numbers ungrouped by default, so `#` gives "4812". Where a count can reach thousands, use `{count, number, grouped}` for "4.812", or pass a number already formatted with `useFormat()`/`getFormat()`.
