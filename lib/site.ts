// The browser tab title, and the name used where one is needed but none is saved in
// Admin → Settings
export const SITE_TITLE = 'Nation of Islam Courses in Islamic Sciences'

type NameSettings = { siteName?: unknown; showSiteName?: unknown } | null | undefined

const savedName = (settings: NameSettings) => (typeof settings?.siteName === 'string' ? settings.siteName.trim() : '')

// For text that needs a name, such as the copyright line
export const getSiteName = (settings: NameSettings) => savedName(settings) || SITE_TITLE

// The name to write next to the logo, or '' when it is hidden or blank
export const getVisibleSiteName = (settings: NameSettings) => (settings?.showSiteName === false ? '' : savedName(settings))
