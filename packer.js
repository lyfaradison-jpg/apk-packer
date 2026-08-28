#!/usr/bin/env node
/**
 * packer.js
 *
 * Usage:
 *  node packer.js --template ./android-template --input ./site.zip --out ./output --package com.example.packed --appName "My App" --permissions CAMERA,RECORD_AUDIO
 *
 * Dependencies: npm i fs-extra unzipper minimist
 */

const fs = require('fs-extra')
const path = require('path')
const unzipper = require('unzipper')
const child = require('child_process')
const minimist = require('minimist')

async function unpackZip(zipPath, dest) {
  return fs.createReadStream(zipPath).pipe(unzipper.Extract({ path: dest })).promise()
}

function runCmd(cmd, cwd) {
  console.log('>', cmd)
  child.execSync(cmd, { stdio: 'inherit', cwd })
}

async function main() {
  const argv = minimist(process.argv.slice(2))
  const template = argv.template || './android-template'
  const input = argv.input
  const out = argv.out || './output'
  const pkg = argv.package || 'com.lyfaradison.packed'
  const appName = argv.appName || 'Packed App'
  const permissions = (argv.permissions || '').split(',').filter(Boolean)

  if (!input) {
    console.error('No --input specified')
    process.exit(1)
  }

  // copy template to working dir
  await fs.remove(out)
  await fs.copy(template, out)

  const assetsDir = path.join(out, 'app', 'src', 'main', 'assets', 'www')
  await fs.remove(assetsDir)
  await fs.ensureDir(assetsDir)

  // If input is zip, unzip, else copy folder
  const stat = await fs.stat(input)
  if (stat.isFile() && path.extname(input).toLowerCase() === '.zip') {
    await unpackZip(input, assetsDir)
  } else if (stat.isDirectory()) {
    await fs.copy(input, assetsDir)
  } else {
    console.error('Input must be a folder or a .zip')
    process.exit(1)
  }

  // Update AndroidManifest package and add uses-permission entries
  const manifestPath = path.join(out, 'app', 'src', 'main', 'AndroidManifest.xml')
  let manifest = await fs.readFile(manifestPath, 'utf8')
  manifest = manifest.replace(/package="[^"]+"/, `package="${pkg}"`)
  // insert uses-permission lines right after <manifest ...>
  const permLines = permissions.map(p => {
    const full = p.includes('.') ? p : `android.permission.${p}`
    return `    <uses-permission android:name="${full}" />`
  }).join('\n')
  manifest = manifest.replace(/<manifest[^>]*>\s*/m, match => match + '\n' + permLines + '\n')
  // update label
  manifest = manifest.replace(/android:label="[^"]*"/, `android:label="${appName}"`)
  await fs.writeFile(manifestPath, manifest, 'utf8')

  // Update applicationId in app/build.gradle
  const buildGradleApp = path.join(out, 'app', 'build.gradle')
  let appGradle = await fs.readFile(buildGradleApp, 'utf8')
  appGradle = appGradle.replace(/applicationId "[^"]+"/, `applicationId "${pkg}"`)
  await fs.writeFile(buildGradleApp, appGradle, 'utf8')

  // Build with Gradle (assembleDebug)
  const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew'
  try {
    runCmd(`${gradlew} assembleDebug --no-daemon`, out)
  } catch (e) {
    console.error('Gradle failed. Make sure Android SDK + build-tools + platform are installed and available.')
    process.exit(1)
  }

  // copy resulting APK
  const apkPath = path.join(out, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
  if (!fs.existsSync(apkPath)) {
    console.error('APK not found at expected path:', apkPath)
    process.exit(1)
  }
  const finalApk = path.resolve(`packed-${Date.now()}.apk`)
  await fs.copy(apkPath, finalApk)
  console.log('Built APK:', finalApk)
}

main().catch(err => { console.error(err); process.exit(1) })
