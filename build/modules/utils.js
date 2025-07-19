function displayType(displayName) {
  if (!(typeof displayName === 'string' || displayName instanceof String)) {
    return 'non-espresso';
  }

  if (
    displayName.toLowerCase().indexOf('ed15p(2024)') > -1 ||
    displayName.toLowerCase().indexOf('ed17p(2023)') > -1
  ) {
    return 'espresso v3';
  }

  if (
    displayName.indexOf('eD15T(2022)') > -1 ||
    displayName.indexOf('eD13T(2022)') > -1 ||
    displayName.indexOf('eD13(2022)') > -1 ||
    displayName.indexOf('eD15(2024)') > -1 ||
    displayName.indexOf('eD15(2025)') > -1
  ) {
    return 'espresso v2';
  }

  if (displayName.indexOf('espresso') > -1) {
    return 'espresso v1';
  }

  if (
    displayName.indexOf('Color LCD') > -1 ||
    displayName.indexOf('In-built Retina Display') > -1 ||
    displayName === ''
  ) {
    return 'laptop';
  }

  return 'non-espresso';
}

function displayTouch(displayName) {
  if (!(typeof displayName === 'string' || displayName instanceof String)) {
    return false;
  }

  if (
    displayName.toLowerCase().indexOf('ed15p(2024)') > -1 ||
    displayName.toLowerCase().indexOf('ed17p(2023)') > -1 ||
    displayName.indexOf('eD15T(2022)') > -1 ||
    displayName.indexOf('eD13T(2022)') > -1 ||
    displayName.indexOf('espresso') > -1
  ) {
    return true;
  } else {
    return false;
  }
}

module.exports = { displayType, displayTouch };
