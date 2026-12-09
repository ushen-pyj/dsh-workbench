import * as esbuild from 'esbuild'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PLUGINS_DIR = join(ROOT, 'plugins')
const WATCH = process.argv.includes('--watch')

function discoverPlugins() {
  if (!existsSync(PLUGINS_DIR)) return []
  const names = readdirSync(PLUGINS_DIR).filter((name) => {
    const dir = join(PLUGINS_DIR, name)
    return statSync(dir).isDirectory() && existsSync(join(dir, 'package.json'))
  })
  return names.map((name) => {
    const dir = join(PLUGINS_DIR, name)
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    return {
      name,
      dir,
      pkgName: pkg.name,
      hostEntry: join(dir, 'src', 'host', 'index.js'),
      hostOut: join(dir, 'index.js'),
      clientEntry: join(dir, 'src', 'client', 'index.js'),
      clientOut: join(dir, 'client.js'),
    }
  })
}

function buildTargets(plugins) {
  const targets = []
  for (const plugin of plugins) {
    if (existsSync(plugin.hostEntry)) {
      targets.push({
        label: `${plugin.name}/index.js`,
        options: {
          entryPoints: [plugin.hostEntry],
          outfile: plugin.hostOut,
          bundle: true,
          platform: 'node',
          format: 'esm',
          target: 'node22',
          packages: 'external',
          logLevel: 'silent',
          banner: {
            js: `// Auto-generated from plugins/${plugin.name}/src/host/ — run \`pnpm build\` after editing src/.`,
          },
        },
      })
    }
    if (existsSync(plugin.clientEntry)) {
      targets.push({
        label: `${plugin.name}/client.js`,
        options: {
          entryPoints: [plugin.clientEntry],
          outfile: plugin.clientOut,
          bundle: true,
          platform: 'browser',
          format: 'cjs',
          target: ['chrome120', 'es2022'],
          external: ['react', 'react-dom'],
          loader: { '.js': 'jsx', '.jsx': 'jsx', '.css': 'text' },
          jsx: 'transform',
          jsxFactory: 'React.createElement',
          jsxFragment: 'React.Fragment',
          logLevel: 'silent',
          banner: {
            js: [
              `// Auto-generated from plugins/${plugin.name}/src/client/ — run \`pnpm build\` after editing src/.`,
              `window.__ModuleLoader__.load({`,
              `  id: ${JSON.stringify(plugin.pkgName)},`,
              `  factory(require) {`,
              `    const module = { exports: {} };`,
              `    const exports = module.exports;`,
            ].join('\n'),
          },
          footer: {
            js: [
              `    return module.exports.default ?? module.exports;`,
              `  },`,
              `});`,
            ].join('\n'),
          },
        },
      })
    }
  }
  return targets
}

function formatSize(filePath) {
  try {
    const kb = statSync(filePath).size / 1024
    return `${kb.toFixed(1)} KB`
  } catch {
    return '?'
  }
}

async function main() {
  const plugins = discoverPlugins()
  const targets = buildTargets(plugins)
  if (targets.length === 0) {
    console.log('No plugin src/ entries found to build.')
    return
  }

  if (WATCH) {
    const contexts = []
    for (const target of targets) {
      const ctx = await esbuild.context({
        ...target.options,
        plugins: [
          {
            name: 'log-rebuild',
            setup(build) {
              build.onEnd((result) => {
                const stamp = new Date().toLocaleTimeString()
                if (result.errors.length > 0) {
                  console.error(`[${stamp}] FAIL ${target.label}`)
                  for (const err of result.errors) console.error(err.text)
                } else {
                  console.log(`[${stamp}] built ${target.label} (${formatSize(target.options.outfile)})`)
                }
              })
            },
          },
        ],
      })
      await ctx.watch()
      contexts.push(ctx)
    }
    console.log(`Watching ${contexts.length} bundle(s)... Press Ctrl+C to stop.`)
    return
  }

  const startedAt = Date.now()
  await Promise.all(
    targets.map(async (target) => {
      await esbuild.build(target.options)
      console.log(`  built ${target.label.padEnd(24)} ${formatSize(target.options.outfile)}`)
    }),
  )
  console.log(`Done in ${Date.now() - startedAt}ms.`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
