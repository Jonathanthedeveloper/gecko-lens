// Signs release builds with the dApp Store keystore. Path and passwords come from
// ~/.gradle/gradle.properties or the environment, never from the repo:
//   dappKeystorePath / DAPP_KEYSTORE_PATH, dappKeystorePwd / DAPP_KEYSTORE_PWD, dappKeyPwd / DAPP_KEY_PWD
// With no keystore configured, release stays unsigned and debug builds are unaffected.
const { withAppBuildGradle } = require('expo/config-plugins')

const SIGNING = `
        dappStore {
            def keystorePath = findProperty("dappKeystorePath") ?: System.getenv("DAPP_KEYSTORE_PATH")
            if (keystorePath) {
                storeFile file(keystorePath)
                storePassword findProperty("dappKeystorePwd") ?: System.getenv("DAPP_KEYSTORE_PWD")
                keyAlias "gecko-lens"
                keyPassword findProperty("dappKeyPwd") ?: System.getenv("DAPP_KEY_PWD")
            }
        }`

module.exports = function withDappStoreSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents
    if (src.includes('dappStore {')) return cfg
    src = src.replace(/signingConfigs \{\n/, (m) => `${m}${SIGNING.slice(1)}\n`)
    src = src.replace(
      /(release \{[\s\S]*?)signingConfig signingConfigs\.debug/,
      '$1signingConfig signingConfigs.dappStore',
    )
    if (!src.includes('signingConfig signingConfigs.dappStore')) {
      throw new Error('with-dapp-store-signing: could not rewrite the release signingConfig')
    }
    cfg.modResults.contents = src
    return cfg
  })
}
