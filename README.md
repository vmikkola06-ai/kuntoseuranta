# Kuntoseuranta

Kevyt selainsovellus oman saliohjelman, ruokavalion ja painon seurantaan. Ei vaadi kirjautumista tai palvelinta — kaikki data tallentuu selaimen local storageen.

## Ominaisuudet

- **Treeni** — muokattava viikko-ohjelma liikkeineen, sarjoineen ja toistoineen; treenien kirjaus ja historia
- **Ruokavalio** — makrotavoitteet (kalorit, proteiini, hiilihydraatit, rasva), viikon ateriasuunnitelma ja päiväkohtainen ruokapäiväkirja
- **Paino** — painomerkinnät, kehityksen viivakaavio ja tilastot

## Käyttö

Avaa `index.html` suoraan selaimessa, tai käynnistä paikallinen palvelin projektin juuresta:

```bash
python3 -m http.server 4173
```

ja avaa `http://localhost:4173`.

## Tekniikka

Puhdas HTML, CSS ja JavaScript — ei riippuvuuksia, ei build-vaihetta.
