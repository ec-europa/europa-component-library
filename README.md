# ECL v5 - Europa Component Library

[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square)](https://github.com/prettier/prettier)
[![lerna](https://img.shields.io/badge/maintained%20with-lerna-cc00ff.svg)](https://lernajs.io/)

The Europa Component Library (ECL) is a library of components applicable to all European Commission and European Union websites. The library contains all available components which you can use to build your website.

All library elements are accompanied with

- documentation: what the component is intended for and recommendations regarding its usage
- demo: visual representation of the component
- code: technologically agnostic HTML/CSS code and twig implementation

## Requirements

ECL is currently using **node 22.12.0 (LTS)**, we recommend using this version (nvm use) to ensure the compatibility with all the ECL dependencies or the ones defined by the ECL Builder.

## Documentation

**📚 [Complete Documentation](docs/README.md)** - Full technical documentation

**Quick links:**

- 🚀 [Getting Started](docs/developers-start-here.md) - Setup, commands, and development workflow
- 📦 [Using Presets](docs/presets.md) - NPM, CDN, and installation guide
- 💻 [JavaScript Guide](docs/javascript.md) - ESM, IIFE, events, and API
- 🎨 [ECL Structure](docs/ecl-structure.md) - Project architecture and organization
- ♿ [Accessibility](docs/accessibility.md) - WCAG compliance guidelines

**Migration:**

- 🔄 [Migrating from v4 to v5](docs/Migrating-v5.md)

## Quick start

The ECL is bundled in various [presets](docs/presets.md) in order to accomodate the different needs of everyone. Once you know which preset you want to use, you can:

- download [the latest release](https://github.com/ec-europa/europa-component-library/releases/latest) of the preset of your choice
- install the preset with npm, e.g. `npm install @ecl/preset-ec`
- use the CDN, https://cdn{1,2,3 or 4}.fpfis.tech.ec.europa.eu/ecl/{tag}/{system}/{path/to/the/asset}. Here's an example:

  ```html
  <link
    rel="stylesheet"
    href="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/styles/optional/ecl-ec-default.css"
    integrity="sha256-zw6/PgYxbPxO4GaXr2JtiRn3No564Tbl2Uf12ZhiY+w= sha384-FDBTEcCrosEmCB0jV3lNQSrZ3Qj8Df8yCK+51MbozuGPSj2OKJRgqc3qw7FSeIqv sha512-DVtG7wwTUTMwENIMvEqgDP1Q0J38iar47F98E4nxbBmMzixmqwT7JKryZ/cirLDy7QS40vSPQdjMMXNd1QStGg=="
    crossorigin="anonymous"
    media="screen"
  />
  ```

  ```html
  <link
    rel="stylesheet"
    href="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/styles/optional/ecl-reset.css"
    integrity="sha256-6zbfcpv1OTZ9CD8UkkcukpA4Rtwg4g88+7oQ/RbouEE= sha384-ZpQ7fntJQBgnEwg4z2S8nh+X0T1h1bgFJpjeu/7ok11aYqhBhP5n6oEfikESoeAd sha512-1TvE3VqOQEOSoOP9LHcD+o2nWPCOFtyfUQ1POYYmPkEgEB35xckAbmvPavAhKE4ysFCFM3biZm4UxLDZHdup6g=="
    crossorigin="anonymous"
    media="screen"
  />
  ```

  ```html
  <link
    rel="stylesheet"
    href="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/styles/ecl-ec.css"
    integrity="sha256-Uq7C+oIh1rTosQPX8IIA/8YuJJUltli/8/uuRoIT01w= sha384-MnCAXL2Ur9U7pEOgxQ7CijTx5YdY07Iecdni9E47taZZpGCh7CTta+SpLGejYY3T sha512-W5tvbW3qDd/g0IDCQwqL/d0jS1Wlpezrs5ZRoOQctlRoDFfoveTlcFp3IlRFwnAJu376VtNE87eOJ8HZS5vGHQ=="
    crossorigin="anonymous"
    media="screen"
  />
  ```

  ```html
  <link
    rel="stylesheet"
    href="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/styles/ecl-ec-utilities.css"
    integrity="sha256-bYr22k6XzUjGI59N//3g6057Z2/FxtzCeHERGIlJE/E= sha384-uT6NgZKP5kL8eJsCckbC0n5GzT3han8uOdgEUfczmK0EUKPH1wVsmGcTccBmMlEH sha512-vkENaAmQ7L+RudAZ6tbWTBjQXlurro7dhN/XnyYxcywRrrLWYf6G0EZy4NrLo5U3W+ODUty9M5ZI/uXKAgDBuQ=="
    crossorigin="anonymous"
    media="screen"
  />
  ```

  ```html
  <link
    rel="stylesheet"
    href="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/styles/ecl-ec-print.css"
    integrity="sha256-X7psIFJbyPXokewHcmCe/vyZ+4Alj/4HSOBDdV0Wuu4= sha384-mR0lkwP8iEQhwxjWmq1PYtmAALxAzWcoE/hzB8OIlCphpM/p1s6tBze9va/34QgQ sha512-hGsWRfof59a3dVnEyClIeZ6yBC3mLxyBLgPrbQ2s4og1qFoiQU9PEQhLMIMUoC0BTIyF2bfpBWD8ki4yurG0Pw=="
    crossorigin="anonymous"
    media="print"
  />
  ```

  ```html
  <link
    rel="stylesheet"
    href="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/styles/optional/ecl-ec-default-print.css"
    integrity="sha256-XK2XAjFNPiFJ8eFWCnoVJ2YJGS3zWuhuP8jFYki/iFQ= sha384-xjrhNlmbZC80lKNmEizdT9M5qMsgBnlx5NrILL1w0Gs3x1M40CcNalxu32Vm6nWX sha512-H7fYTNltC6ZM5RU/QThTkTUsLGSWvmLsxnhezjP1xTaQxsm6Wrb/L0NUwz7I85+Y5chr/y8rcS8TqXs4elFpRA=="
    crossorigin="anonymous"
    media="print"
  />
  ```

  ```html
  <script
    src="https://cdn1.fpfis.tech.ec.europa.eu/ecl/v5.6.0/ec/scripts/ecl-ec.js"
    integrity="sha256-LWGFTVMdm6b0yzBZeq67xhUi3nLS7JnXeACYcUjQREc= sha384-Nw1ofpnkYUcuIjc0S0mG7y3p2ZJtWTyVrO+PW4i74BYaIqBjFSy9YzAEhhCqLPpd sha512-Jb69/Yypf9gowlfUn6cL+cjec1YHcnEqsfAUdBhhjlC6t/lvysFva4zTOytJ6ZIuh0zDNy390EvWiTVBnnRgoQ=="
    crossorigin="anonymous"
  ></script>
  ```

### :warning: duet js

ECL uses [Duet datepicker](https://duetds.github.io/date-picker/) and this library is not bundled by ECL.
Therefore **duet js needs to be loaded or bundled by the application or website using ECL**, depending on the needs, it is only required when a datepicker instance is present in a webpage.
This library can be loaded from a CDN or fetched from the respective npm package for then hosting it locally.
The order of the scripts should be:

- duet.esm.js
- ecl.esm.js

If hosted locally you will need the entire `dist` folder as found in the npm package `@duetds/date-picker` or in the tarball at https://registry.npmjs.org/@duetds/date-picker/-/date-picker-1.4.0.tgz to be accessible by your webserver.
More detailed info are available in the getting started page in the ECL website.

## Need help?

Please contact [COMM Europa Management](mailto:Europamanagement@ec.europa.eu) for support on using this resource for a European Commission website.

## Previous major versions

- v4.10.0 [sources](https://github.com/ec-europa/europa-component-library/tree/v4) - [release](https://github.com/ec-europa/europa-component-library/releases/tag/v4.10.0) - [website](https://ec.europa.eu/component-library/v4.10.0/)
- v3.13.0: [sources](https://github.com/ec-europa/europa-component-library/tree/v3) - [release](https://github.com/ec-europa/europa-component-library/releases/tag/v3.13.0) - [website](https://ec.europa.eu/component-library/v3.13.0/)
- v2.39.0: [sources](https://github.com/ec-europa/europa-component-library/tree/v2) - [release](https://github.com/ec-europa/europa-component-library/releases/tag/v2.39.0) - [website](https://ec.europa.eu/component-library/v2.39.0/)
- v1.15.0: [sources](https://github.com/ec-europa/europa-component-library/tree/v1) - [release](https://github.com/ec-europa/europa-component-library/releases/tag/v1.15.0) - [website](https://ec.europa.eu/component-library/v1.15.0/)
- v0.24.3: [sources](https://github.com/ec-europa/europa-component-library/tree/v0) - [release](https://github.com/ec-europa/europa-component-library/releases/tag/v0.24.3) - [website](https://ec.europa.eu/component-library/v0.24.3/)
