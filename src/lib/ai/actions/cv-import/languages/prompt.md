## Section: languages

Return `languages`: every human language the CV lists, usually under a heading such as "Languages", "Langues", or "Sprachen". Programming languages are not languages.

For each language return `name` and `level`.

- **name**: the language name exactly as written in the CV, in the CV's language ("Anglais" stays "Anglais", "English" stays "English"). Never translate it.
- **level**: one of {{languageLevels}}, only when a level is written next to the language. Map the written level:

| Written | Value |
|---|---|
| native, mother tongue, bilingual, langue maternelle, bilingue, Muttersprache | native |
| fluent, C2, courant, fließend, full professional | fluent |
| professional, advanced, business, C1, B2, avancé, verhandlungssicher | professional |
| intermediate, conversational, B1, intermédiaire, gute Kenntnisse | conversational |
| basic, beginner, elementary, A1, A2, notions, scolaire, Grundkenntnisse | basic |

When no level is written for that language, or only a graphic such as dots or stars that the text does not show, level is null.
