# Shared GitHub Actions for all AIGC apps

## i18n

```yml
name: Preview

concurrency:
  group: preview
  cancel-in-progress: true

on:
  pull_request:
  push:
    branches:
      - 'main'
  workflow_dispatch:

jobs:
  build-and-preview:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ./webapp
    steps:
      - name: Checkout 🛎️
        uses: actions/checkout@v3
        with:
          submodules: recursive
          token: ${{ secrets.JINA_DEV_BOT}}

      - name: i18n
        uses: jina-ai/thinapps-shared/actions/i18n@main
        with:
          path: ${{ github.workspace }}/webapp/src/i18n
          token: ${{ secrets.GOOGLE_TRANSLATE_SERVICE_ACCOUNT }}
      - if: github.event_name == 'push'
        uses: stefanzweifel/git-auto-commit-action@v4
        with:
          commit_message: 'chore: internationalization'

      - More steps...
```

Notice that you need to add `GOOGLE_TRANSLATE_SERVICE_ACCOUNT` to the actions secrets in repo's settings. How to get the value of such secret?

1. Create a Google Service Account, which have `Cloud Translation API Admin` Role. 
2. Download the credential of this Google Service Account. Normally it would be a `json` or `p12` format.
3. Run `echo xxx.json | base64` to get the base64 version.
4. Put the base64 string to the GitHub Action secret.