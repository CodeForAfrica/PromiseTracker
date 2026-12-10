import type {
  CollectionAfterChangeHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  PayloadRequest,
} from 'payload'

import { can } from './access'
import { ADMIN_GROUPS } from './adminGroups'
import { refreshOnChange, SKIP_REFRESH } from './cache'
import {
  COUNTRY_CODES,
  countryDefaults,
  countryName,
  countryNames,
  isCountryCode,
  REGIONS,
} from './countryList'
import { related, relatedSection } from './joins'
import { DEFAULT_LOCALE, isLocaleCode, REGISTERED_LOCALES } from './locales'
import { readReadyOrStaff, withPublishing } from './publishing'

const tagsFor = (doc: { code?: unknown }) =>
  typeof doc.code === 'string' ? [`country:${doc.code}`, 'countries'] : ['countries']

const cacheHooks = refreshOnChange(tagsFor)

const LANGUAGE_OPTIONS = REGISTERED_LOCALES.map((l) => ({
  label: `${l.label} (${l.code})`,
  value: l.code,
}))

const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === 'string' && !value.trim()) ||
  (Array.isArray(value) && value.length === 0)

/**
 * Choosing a country fills in what the country list knows: its region, its
 * languages, and, when it is created, its name in the language being edited.
 * An editor's own values are kept, and a name an editor later clears stays
 * cleared, which takes the country off the site in that language.
 */
const fillFromList: CollectionBeforeValidateHook = ({ data, originalDoc, operation, req }) => {
  if (!data || !isCountryCode(data.code)) return data
  const defaults = countryDefaults(data.code)
  const value = (key: string): unknown => (key in data ? data[key] : originalDoc?.[key])
  const locale = isLocaleCode(req.locale) ? req.locale : DEFAULT_LOCALE
  const chosen = value('languages')
  const languages = Array.isArray(chosen) && chosen.length > 0 ? chosen : defaults.languages
  // The default comes from the languages in use: the editor's, or the list's.
  const [firstLanguage] = languages
  return {
    ...data,
    ...(isEmpty(value('region')) ? { region: defaults.region } : {}),
    ...(isEmpty(chosen) ? { languages } : {}),
    ...(isEmpty(value('defaultLanguage')) ? { defaultLanguage: firstLanguage } : {}),
    ...(operation === 'create' && isEmpty(value('name'))
      ? { name: countryName(data.code, locale) }
      : {}),
  }
}

const FILLING_NAMES = 'promisetracker:fillingCountryNames'

/**
 * A save writes one language. After a country is added, or its code changes,
 * this fills its standard name in every other language that has none.
 */
const fillNamesInEveryLanguage: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
  context,
}) => {
  if (context[FILLING_NAMES] || !isCountryCode(doc.code)) return doc
  if (operation === 'update' && previousDoc?.code === doc.code) return doc
  // A copy of the request, so reading and writing every language here does not
  // switch the caller's request to every language. It shares the transaction.
  const local = { ...req } as PayloadRequest
  const stored: unknown = await req.payload.findByID({
    collection: 'countries',
    joins: false,
    id: doc.id,
    locale: 'all',
    depth: 0,
    // The system fills names it knows, whoever saved the country.
    overrideAccess: true,
    req: local,
  })
  const name: unknown = stored && typeof stored === 'object' ? Reflect.get(stored, 'name') : null
  const current = name && typeof name === 'object' ? (name as Record<string, unknown>) : {}
  const names = countryNames(doc.code)
  const missing = Object.fromEntries(
    Object.entries(names).filter(([locale]) => isEmpty(current[locale])),
  )
  if (Object.keys(missing).length === 0) return doc
  for (const [locale, value] of Object.entries(missing)) {
    if (!isLocaleCode(locale)) continue
    await req.payload.update({
      collection: 'countries',
      id: doc.id,
      locale,
      data: { name: value },
      // As above: these are names from the country list, not anyone's edit.
      overrideAccess: true,
      // The save that added the country refreshes its pages once, after this.
      context: { [FILLING_NAMES]: true, [SKIP_REFRESH]: true },
      req: { ...req } as PayloadRequest,
    })
  }
  return doc
}

/**
 * A country (section 7.1). An administrator picks it from the list of
 * African countries, and its names, region and languages are filled in.
 * Its code is part of every address on the site. Only super-admins manage
 * countries (section 13.2).
 *
 * The root area arrives with areas in #645, which adds the field.
 */
export const Countries: CollectionConfig = withPublishing(
  {
    slug: 'countries',
    admin: {
      group: ADMIN_GROUPS.places,
      useAsTitle: 'name',
      defaultColumns: ['name', 'code', 'region', 'recordStatus', 'publishedIn'],
    },
    access: {
      read: readReadyOrStaff,
      create: can.manageStructure,
      update: can.manageStructure,
      delete: can.manageStructure,
    },
    hooks: {
      beforeValidate: [fillFromList],
      afterChange: [fillNamesInEveryLanguage, cacheHooks.afterChange],
      afterDelete: [cacheHooks.afterDelete],
    },
    fields: [
      {
        // Stored as the code, chosen by name. It never changes once saved, since
        // it is part of every address on the site.
        name: 'code',
        label: 'Country',
        type: 'select',
        required: true,
        unique: true,
        index: true,
        options: COUNTRY_CODES.map((code) => ({
          label: countryName(code, DEFAULT_LOCALE),
          value: code,
        })).sort((a, b) => a.label.localeCompare(b.label)),
        access: { update: () => false },
      },
      {
        name: 'codeShown',
        label: 'Code',
        type: 'text',
        // Not stored. Shows the code beside the form, as it appears in addresses.
        virtual: true,
        admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.id) },
        hooks: {
          afterRead: [
            ({ siblingData }) => (typeof siblingData.code === 'string' ? siblingData.code : null),
          ],
        },
      },
      {
        name: 'name',
        type: 'text',
        localized: true,
        admin: {
          // The name comes from the country chosen above, so the form asks for
          // nothing until the country is saved. Then an editor can change it.
          condition: (data) => Boolean(data?.id),
        },
      },
      {
        name: 'region',
        type: 'select',
        options: REGIONS.map((value) => ({ label: value, value })),
        admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.id) },
      },
      {
        type: 'row',
        fields: [
          {
            name: 'languages',
            type: 'select',
            hasMany: true,
            options: LANGUAGE_OPTIONS,
          },
          {
            name: 'defaultLanguage',
            type: 'select',
            options: LANGUAGE_OPTIONS,
            validate: (
              value: unknown,
              { siblingData }: { siblingData: { languages?: unknown } },
            ) => {
              if (isEmpty(value)) return true
              const languages = Array.isArray(siblingData.languages) ? siblingData.languages : []
              return languages.includes(value) ? true : 'Choose one of the country’s languages.'
            },
          },
        ],
      },
      { name: 'about', type: 'textarea', localized: true },
      {
        type: 'row',
        fields: [
          {
            name: 'image',
            type: 'upload',
            relationTo: 'media',
            admin: { description: "The photograph behind the country page's heading." },
          },
          { name: 'imageCredit', type: 'text' },
        ],
      },
      {
        name: 'rootArea',
        type: 'relationship',
        relationTo: 'areas',
        // Only this country's areas.
        filterOptions: ({ id }) => (id ? { country: { equals: id } } : false),
        admin: {
          position: 'sidebar',
          condition: (data) => Boolean(data?.id),
          description: 'The area for the whole country. Set when that area is added.',
        },
      },
      relatedSection(
        related({
          name: 'areas',
          label: 'Areas',
          collection: 'areas',
          on: 'country',
          // Payload cannot sort a join by a field with a value per language, such as the name.
          defaultSort: 'slug',
          columns: ['name', 'type', 'parent', 'slug'],
        }),
        related({
          name: 'offices',
          label: 'Offices',
          collection: 'offices',
          on: 'country',
          defaultSort: 'order',
          columns: ['name', 'shortName', 'areaType'],
        }),
        related({
          name: 'actors',
          label: 'Actors',
          collection: 'actors',
          on: 'country',
          defaultSort: 'name',
          columns: ['name', 'kind', 'recordStatus'],
        }),
      ),
    ],
  },
  ['name'],
)
