import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const TRANSLATIONS_DIRECTORY = path.resolve('src/i18n/locales')
const LANGUAGES = ['en', 'ro', 'hu']
const SOURCE_LANGUAGE = 'en'

const errors = []

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readJson(filePath) {
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'))

    if (!isObject(data)) {
      errors.push(`Invalid translation object: ${filePath}`)
      return null
    }

    return data
  } catch (error) {
    errors.push(`Invalid JSON: ${filePath}: ${error.message}`)
    return null
  }
}

function getNamespaces(language) {
  const directory = path.join(TRANSLATIONS_DIRECTORY, language)

  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    errors.push(`Missing language directory: ${language}`)
    return []
  }

  return fs
    .readdirSync(directory)
    .filter(file => file.endsWith('.json'))
    .sort()
}

function getPlaceholders(value) {
  return [
    ...new Set(
      Array.from(value.matchAll(/\{\{\s*-?\s*([^},]+?)(?:,[^}]+)?\s*\}\}/g), match =>
        match[1].trim(),
      ),
    ),
  ].sort()
}

function validateValues(translations, location) {
  for (const [key, value] of Object.entries(translations)) {
    const currentPath = `${location}.${key}`

    if (isObject(value)) {
      validateValues(value, currentPath)
      continue
    }

    if (typeof value !== 'string') {
      errors.push(`Invalid translation type: ${currentPath}`)
      continue
    }

    if (value.trim().length === 0) {
      errors.push(`Empty translation: ${currentPath}`)
    }
  }
}

function compareTranslations(source, target, location) {
  for (const key of Object.keys(source)) {
    const currentPath = `${location}.${key}`

    if (!Object.hasOwn(target, key)) {
      errors.push(`Missing key: ${currentPath}`)
      continue
    }

    const sourceValue = source[key]
    const targetValue = target[key]

    if (isObject(sourceValue) && isObject(targetValue)) {
      compareTranslations(sourceValue, targetValue, currentPath)
      continue
    }

    if (typeof sourceValue !== 'string' || typeof targetValue !== 'string') {
      errors.push(`Translation type mismatch: ${currentPath}`)
      continue
    }

    const sourcePlaceholders = getPlaceholders(sourceValue)
    const targetPlaceholders = getPlaceholders(targetValue)

    if (JSON.stringify(sourcePlaceholders) !== JSON.stringify(targetPlaceholders)) {
      errors.push(
        `Interpolation mismatch: ${currentPath}. ` +
          `Expected: [${sourcePlaceholders.join(', ')}]. ` +
          `Found: [${targetPlaceholders.join(', ')}]`,
      )
    }
  }

  for (const key of Object.keys(target)) {
    if (!Object.hasOwn(source, key)) {
      errors.push(`Unexpected key: ${location}.${key}`)
    }
  }
}

function validateNamespaceImports(namespacesByLanguage) {
  const indexPath = path.resolve('src/i18n/index.ts')

  if (!fs.existsSync(indexPath)) {
    errors.push('Missing i18next configuration: src/i18n/index.ts')
    return
  }

  const sourceFile = ts.createSourceFile(
    indexPath,
    fs.readFileSync(indexPath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  )

  const imports = new Map()
  let resources

  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.importClause?.name
    ) {
      imports.set(statement.moduleSpecifier.text, statement.importClause.name.text)
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (
          ts.isIdentifier(declaration.name) &&
          declaration.name.text === 'resources' &&
          declaration.initializer &&
          ts.isObjectLiteralExpression(declaration.initializer)
        ) {
          resources = declaration.initializer
        }
      }
    }
  }

  if (!resources) {
    errors.push('Missing i18next resources object')
    return
  }

  function getProperty(object, name) {
    return object.properties.find(
      property =>
        ts.isPropertyAssignment(property) &&
        (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
        property.name.text === name,
    )
  }

  for (const language of LANGUAGES) {
    const languageProperty = getProperty(resources, language)

    if (!languageProperty || !ts.isObjectLiteralExpression(languageProperty.initializer)) {
      errors.push(`Missing i18next resources for language: ${language}`)
      continue
    }

    const languageResources = languageProperty.initializer
    const expectedNamespaces = new Set()

    for (const namespace of namespacesByLanguage.get(language)) {
      const namespaceName =
        namespace === 'common.json' ? 'Common' : path.basename(namespace, '.json')

      expectedNamespaces.add(namespaceName)

      const importPath = `./locales/${language}/${namespace}`
      const importedName = imports.get(importPath)

      if (!importedName) {
        errors.push(`Missing i18next import: ${language}/${namespace}`)
        continue
      }

      const namespaceProperty = getProperty(languageResources, namespaceName)

      if (!namespaceProperty) {
        errors.push(`Missing i18next namespace: ${language}/${namespaceName}`)
        continue
      }

      if (
        !ts.isIdentifier(namespaceProperty.initializer) ||
        namespaceProperty.initializer.text !== importedName
      ) {
        errors.push(`Incorrect i18next resource: ${language}/${namespaceName}`)
      }
    }

    for (const property of languageResources.properties) {
      if (
        ts.isPropertyAssignment(property) &&
        (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
        !expectedNamespaces.has(property.name.text)
      ) {
        errors.push(`Unexpected i18next namespace: ${language}/${property.name.text}`)
      }
    }
  }
}

const namespacesByLanguage = new Map(LANGUAGES.map(language => [language, getNamespaces(language)]))

const sourceNamespaces = namespacesByLanguage.get(SOURCE_LANGUAGE)

if (sourceNamespaces.length === 0) {
  errors.push(`No translation files found for ${SOURCE_LANGUAGE}`)
}

for (const language of LANGUAGES) {
  const namespaces = namespacesByLanguage.get(language)

  for (const namespace of sourceNamespaces) {
    if (!namespaces.includes(namespace)) {
      errors.push(`Missing translation file: ${language}/${namespace}`)
    }
  }

  for (const namespace of namespaces) {
    if (!sourceNamespaces.includes(namespace)) {
      errors.push(`Unexpected translation file: ${language}/${namespace}`)
    }
  }
}

const translationsByLanguage = new Map()

for (const language of LANGUAGES) {
  const translations = new Map()

  for (const namespace of namespacesByLanguage.get(language)) {
    const filePath = path.join(TRANSLATIONS_DIRECTORY, language, namespace)

    const data = readJson(filePath)

    if (data !== null) {
      validateValues(data, `${language}/${namespace}`)
      translations.set(namespace, data)
    }
  }

  translationsByLanguage.set(language, translations)
}

const sourceTranslations = translationsByLanguage.get(SOURCE_LANGUAGE)

for (const language of LANGUAGES) {
  if (language === SOURCE_LANGUAGE) {
    continue
  }

  const targetTranslations = translationsByLanguage.get(language)

  for (const [namespace, source] of sourceTranslations) {
    const target = targetTranslations.get(namespace)

    if (target) {
      compareTranslations(source, target, `${language}/${namespace}`)
    }
  }
}

validateNamespaceImports(namespacesByLanguage)

if (errors.length > 0) {
  console.error('\nTranslation validation failed:\n')

  for (const error of errors) {
    console.error(`- ${error}`)
  }

  console.error(`\nTotal errors: ${errors.length}`)
  process.exit(1)
}

console.log('Translation validation passed for EN, RO and HU.')
