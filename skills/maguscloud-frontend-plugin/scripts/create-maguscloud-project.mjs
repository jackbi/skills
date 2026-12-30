#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES = ['vue3', 'vue2', 'dashboard', 'uniapp'];
const TEMP_PROJECT_NAME = 'maguscloudScaffold';
const DEFAULT_PORT = '40000';
const DEFAULT_BACKEND = 'http://192.168.20.30';
const DEFAULT_CLI_VERSION = '1.1.11';

const HELP = `麦杰云平台前端项目创建脚本

用法：
  node create-maguscloud-project.mjs [项目目录名] [选项]

不传项目目录名且当前目录为空时，直接在当前空目录内创建项目。

选项：
  -t, --template <name>      模板：vue3 | vue2 | dashboard | uniapp（默认 vue3）
  -d, --dir <path>           指定目标目录（适合已有空目录）
      --name <name>          应用名称，写入 VITE_APP_MAGUS_LOCAL_APP / VUE_APP_MAGUS_LOCAL_APP
      --app-code <code>      应用编码（camelCase），同时也是嵌入式路由 base，默认由目录名推导
      --app-id <id>          DOM/应用标识，默认由应用编码转短横线小写
      --port <number>        开发端口（默认 ${DEFAULT_PORT}）
      --backend <url>        后端地址（默认 ${DEFAULT_BACKEND}）
      --install              创建后安装依赖（默认不安装）
      --package-manager <pm> 包管理器：pnpm | npm（默认 pnpm）
      --cli <path>           指定 create-app.js 路径
      --dlx                  未找到本地/全局 CLI 时使用 pnpm dlx 调用 create-maguscloud-app
      --cli-version <ver>    --dlx 使用的 CLI 版本（默认 ${DEFAULT_CLI_VERSION}）
      --dry-run              仅打印创建计划，不写入文件
  -h, --help                 显示帮助

CLI 查找顺序：
  --cli / 环境变量 MAGUSCLOUD_CLI
  -> 从当前目录向上查找 packages/maguscloud-cli/bin/create-app.js
  -> 从脚本所在目录向上查找同一路径
  -> PATH 中的 create-maguscloud-app
  -> 指定 --dlx 时使用 pnpm dlx create-maguscloud-app@版本
`;

function fail(message) {
  console.error(`错误：${message}`);
  process.exit(1);
}

function toCamelCase(value) {
  const parts = value
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (!parts.length) return '';
  const [first, ...rest] = parts;
  return (
    first.toLowerCase() +
    rest.map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join('')
  );
}

function toAppId(appCode) {
  return appCode.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

function readValue(arg, args, index) {
  if (arg.includes('=')) {
    return { value: arg.slice(arg.indexOf('=') + 1), nextIndex: index };
  }
  const value = args[index + 1];
  if (value === undefined || value.startsWith('-')) {
    throw new Error(`参数 ${arg} 缺少值`);
  }
  return { value, nextIndex: index + 1 };
}

function parseArgs(argv) {
  const options = {
    template: 'vue3',
    dir: '',
    name: '',
    appCode: '',
    appId: '',
    port: DEFAULT_PORT,
    backend: DEFAULT_BACKEND,
    packageManager: 'pnpm',
    install: false,
    dryRun: false,
    cli: '',
    dlx: false,
    cliVersion: DEFAULT_CLI_VERSION,
    projectName: '',
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg) continue;
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      continue;
    }
    if (arg === '--install') {
      options.install = true;
      continue;
    }
    if (arg === '--no-install') {
      options.install = false;
      continue;
    }
    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (arg === '--dlx') {
      options.dlx = true;
      continue;
    }

    const valueFlags = new Map([
      ['-t', 'template'],
      ['--template', 'template'],
      ['-d', 'dir'],
      ['--dir', 'dir'],
      ['--name', 'name'],
      ['--app-code', 'appCode'],
      ['--app-id', 'appId'],
      ['--port', 'port'],
      ['--backend', 'backend'],
      ['--package-manager', 'packageManager'],
      ['--cli', 'cli'],
      ['--cli-version', 'cliVersion'],
    ]);
    const flagName = arg.includes('=') ? arg.slice(0, arg.indexOf('=')) : arg;
    if (valueFlags.has(flagName)) {
      const { value, nextIndex } = readValue(arg, argv, index);
      options[valueFlags.get(flagName)] = value;
      index = nextIndex;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`未知参数：${arg}`);
    }
    if (!options.projectName) {
      options.projectName = arg;
      continue;
    }
    throw new Error(`多余的位置参数：${arg}`);
  }
  return options;
}

function isDirectoryEmpty(dir) {
  if (!fs.existsSync(dir)) return true;
  if (!fs.statSync(dir).isDirectory()) return false;
  return fs.readdirSync(dir).length === 0;
}

function validateProjectName(name) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) {
    throw new Error(`项目目录名只能是字母、数字、点、下划线或短横线，且必须以字母或数字开头：${name}`);
  }
}

function findLocalCli(startDir) {
  let dir = path.resolve(startDir);
  while (true) {
    const candidate = path.join(dir, 'packages/maguscloud-cli/bin/create-app.js');
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function executableExists(name) {
  const finder = process.platform === 'win32' ? 'where' : 'which';
  const result = spawnSync(finder, [name], { stdio: 'ignore' });
  return result.status === 0;
}

function resolveCli(options) {
  const explicit = options.cli || process.env.MAGUSCLOUD_CLI || '';
  if (explicit) {
    const cliPath = path.resolve(process.cwd(), explicit);
    if (!fs.existsSync(cliPath) || !fs.statSync(cliPath).isFile()) {
      throw new Error(`指定的 CLI 文件不存在：${cliPath}`);
    }
    return { mode: 'local', command: process.execPath, prefixArgs: [cliPath], label: cliPath };
  }

  const localCli = findLocalCli(process.cwd()) || findLocalCli(SCRIPT_DIR);
  if (localCli) {
    return { mode: 'local', command: process.execPath, prefixArgs: [localCli], label: localCli };
  }

  if (executableExists('create-maguscloud-app')) {
    return {
      mode: 'command',
      command: 'create-maguscloud-app',
      prefixArgs: [],
      label: 'create-maguscloud-app',
    };
  }

  if (options.dlx) {
    if (!executableExists('pnpm')) {
      throw new Error('已指定 --dlx，但未找到 pnpm');
    }
    return {
      mode: 'dlx',
      command: 'pnpm',
      prefixArgs: ['dlx', `create-maguscloud-app@${options.cliVersion}`],
      label: `pnpm dlx create-maguscloud-app@${options.cliVersion}`,
    };
  }

  throw new Error(
    '未找到麦杰云平台 CLI。请先安装 create-maguscloud-app，或用 --cli 指定 packages/maguscloud-cli/bin/create-app.js，或加 --dlx 通过 pnpm 远程调用。',
  );
}

function buildConfig(options) {
  const cwd = process.cwd();
  let targetDir;
  let projectName;

  if (options.dir) {
    targetDir = path.resolve(cwd, options.dir);
    projectName = options.projectName || path.basename(targetDir);
  } else if (options.projectName) {
    validateProjectName(options.projectName);
    targetDir = path.resolve(cwd, options.projectName);
    projectName = options.projectName;
  } else {
    if (!isDirectoryEmpty(cwd)) {
      throw new Error('未提供项目目录名，且当前目录非空。请传入 <项目目录名> 或使用 --dir 指定空目录。');
    }
    targetDir = cwd;
    projectName = path.basename(cwd);
  }

  if (path.parse(targetDir).root === targetDir) {
    throw new Error('不能在文件系统根目录创建项目');
  }
  if (!projectName) {
    throw new Error('无法推导项目目录名，请传入 <项目目录名> 或 --dir');
  }

  if (!TEMPLATES.includes(options.template)) {
    throw new Error(`不支持的模板：${options.template}（可选：${TEMPLATES.join('、')}；不使用 sis）`);
  }

  const port = String(options.port);
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error(`端口必须是 1-65535 的整数：${options.port}`);
  }

  let backendUrl;
  try {
    backendUrl = new URL(options.backend);
  } catch {
    throw new Error(`后端地址不是合法 URL：${options.backend}`);
  }
  if (!['http:', 'https:'].includes(backendUrl.protocol)) {
    throw new Error(`后端地址必须使用 http 或 https：${options.backend}`);
  }

  if (!['pnpm', 'npm'].includes(options.packageManager)) {
    throw new Error(`不支持的包管理器：${options.packageManager}（可选：pnpm、npm）`);
  }

  const appName = options.name || projectName;
  const appCode = options.appCode || toCamelCase(projectName);
  if (!appCode || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(appCode)) {
    throw new Error(
      `无法生成合法的应用编码（需要 camelCase 字母数字）。请用 --app-code 指定，例如 demoCenter。当前推导值：${appCode || '(空)'}`,
    );
  }
  const appId = options.appId || toAppId(appCode);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(appId)) {
    throw new Error(`应用 ID 只能包含字母、数字和短横线：${appId}`);
  }

  if (fs.existsSync(targetDir)) {
    if (!fs.statSync(targetDir).isDirectory()) {
      throw new Error(`目标路径不是目录：${targetDir}`);
    }
    if (!isDirectoryEmpty(targetDir)) {
      throw new Error(`目标目录非空，拒绝覆盖：${targetDir}`);
    }
  }

  return {
    cwd,
    targetDir,
    projectName,
    appName,
    appCode,
    appId,
    appFolder: `app-${appCode}`,
    port,
    backend: options.backend,
    template: options.template,
    packageManager: options.packageManager,
    install: options.install,
    dryRun: options.dryRun,
  };
}

function patchEnvFile(filePath, config) {
  if (!fs.existsSync(filePath)) return;
  const original = fs.readFileSync(filePath, 'utf8');
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const lines = original.split(/\r?\n/).map((line) => {
    const match = line.match(/^(\s*)([A-Za-z0-9_]+)(\s*=\s*)(.*)$/);
    if (!match) return line;
    const key = match[2];
    let value;
    if (/(?:^|_)LOCAL_APP$/.test(key)) {
      value = config.appName;
    } else if (/_LOCAL_APP_NAME$/.test(key)) {
      value = config.appFolder;
    } else if (/_LOCAL_APP_ID$/.test(key)) {
      value = config.appId;
    } else if (/_LOCAL_APP_CODE$/.test(key)) {
      value = config.appCode;
    } else if (/_LOCAL_APP_PORT$/.test(key)) {
      value = config.port;
    } else if (
      /_REQUESTADDRESS$/.test(key) ||
      /_URLADDRESS$/.test(key) ||
      key === 'VITE_SERVER_BASEURL' ||
      key === 'VITE_UPLOAD_BASEURL'
    ) {
      value = config.backend;
    }
    if (value === undefined) return line;
    return `${match[1]}${key}${match[3]}${value}`;
  });

  if (
    config.template === 'vue2' &&
    lines.some((line) => line.includes('VUE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS')) &&
    !lines.some((line) => line.includes('VUE_APP_MAGUS_LOCAL_APP_URLADDRESS'))
  ) {
    const requestIndex = lines.findIndex((line) =>
      line.includes('VUE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS'),
    );
    lines.splice(
      requestIndex + 1,
      0,
      `VUE_APP_MAGUS_LOCAL_APP_URLADDRESS = ${config.backend}`,
    );
  }

  fs.writeFileSync(filePath, lines.join(eol));
}

function patchScaffold(projectDir, config) {
  for (const envFile of ['.env.development', '.env.production']) {
    patchEnvFile(path.join(projectDir, envFile), config);
  }

  const packagePath = path.join(projectDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  const oldAppFolder = `app-${toCamelCase(TEMP_PROJECT_NAME)}`;
  pkg.name = config.appCode;
  if (pkg.scripts && typeof pkg.scripts.macdelete === 'string') {
    pkg.scripts.macdelete = pkg.scripts.macdelete.split(oldAppFolder).join(config.appFolder);
  }
  fs.writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
}

function moveScaffold(scaffoldDir, targetDir, targetExisted) {
  if (!targetExisted) {
    fs.mkdirSync(path.dirname(targetDir), { recursive: true });
    try {
      fs.renameSync(scaffoldDir, targetDir);
      return;
    } catch (error) {
      if (error.code !== 'EXDEV') throw error;
    }
  }
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(scaffoldDir)) {
    fs.cpSync(path.join(scaffoldDir, entry), path.join(targetDir, entry), { recursive: true });
  }
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    fail(error.message);
  }

  if (options.help) {
    console.log(HELP);
    return;
  }

  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 22) {
    fail(`当前 CLI 要求 Node.js 22+，检测到 ${process.versions.node}`);
  }

  let config;
  let cli;
  try {
    config = buildConfig(options);
    cli = resolveCli(options);
  } catch (error) {
    fail(error.message);
  }

  if (config.dryRun) {
    console.log('创建计划（未写入文件）：');
    console.log(`  模板：        ${config.template}`);
    console.log(`  目标目录：    ${config.targetDir}`);
    console.log(`  应用名称：    ${config.appName}`);
    console.log(`  应用编码：    ${config.appCode}`);
    console.log(`  应用 ID：     ${config.appId}`);
    console.log(`  资源目录名：  ${config.appFolder}`);
    console.log(`  端口：        ${config.port}`);
    console.log(`  后端地址：    ${config.backend}`);
    console.log(`  CLI：         ${cli.label}`);
    console.log(`  创建后安装：  ${config.install ? `是（${config.packageManager}）` : '否'}`);
    return;
  }

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'maguscloud-create-'));
  const tempCwd = path.join(tempRoot, 'work');
  const targetExisted = fs.existsSync(config.targetDir);

  try {
    fs.mkdirSync(tempCwd, { recursive: true });
    const cliArgs = [TEMP_PROJECT_NAME, '--template', config.template];
    const spawnArgs = [...cli.prefixArgs, ...cliArgs];
    console.log(`使用 CLI：${cli.label}`);
    const result = spawnSync(cli.command, spawnArgs, {
      cwd: tempCwd,
      stdio: 'inherit',
    });
    if (result.error) {
      throw new Error(`CLI 启动失败：${result.error.message}`);
    }
    if (result.status !== 0) {
      throw new Error(`CLI 执行失败，退出码：${result.status ?? 'unknown'}`);
    }

    const scaffoldDir = path.join(tempCwd, TEMP_PROJECT_NAME);
    if (!fs.existsSync(scaffoldDir)) {
      throw new Error(`CLI 未生成预期的模板目录：${scaffoldDir}`);
    }

    patchScaffold(scaffoldDir, config);
    moveScaffold(scaffoldDir, config.targetDir, targetExisted);

    if (config.install) {
      console.log(`使用 ${config.packageManager} 安装依赖...`);
      const installResult = spawnSync(config.packageManager, ['install'], {
        cwd: config.targetDir,
        stdio: 'inherit',
      });
      if (installResult.error) {
        throw new Error(`依赖安装启动失败：${installResult.error.message}`);
      }
      if (installResult.status !== 0) {
        throw new Error(`依赖安装失败，退出码：${installResult.status ?? 'unknown'}`);
      }
    }

    const devCommand = {
      vue3: 'pnpm dev',
      vue2: 'pnpm serve',
      dashboard: 'pnpm dev',
      uniapp: 'pnpm dev:h5',
    }[config.template];
    const relativeTarget = path.relative(config.cwd, config.targetDir) || '.';

    console.log('');
    console.log('项目创建完成：');
    console.log(`  目录：      ${config.targetDir}`);
    console.log(`  模板：      ${config.template}`);
    console.log(`  应用名称：  ${config.appName}`);
    console.log(`  应用编码：  ${config.appCode}`);
    console.log(`  应用 ID：   ${config.appId}`);
    console.log(`  资源目录：  ${config.appFolder}`);
    console.log(`  端口：      ${config.port}`);
    console.log(`  后端地址：  ${config.backend}`);
    console.log('');
    console.log('下一步：');
    if (relativeTarget !== '.') {
      console.log(`  cd ${relativeTarget}`);
    }
    if (!config.install) {
      console.log(`  ${config.packageManager} install`);
    }
    console.log(`  ${devCommand}`);
    console.log(
      ['dashboard', 'uniapp'].includes(config.template)
        ? '  按 validation.md 检查独立运行与目标平台构建。'
        : '  按 validation.md 检查独立运行与 qiankun 宿主接入。',
    );
  } catch (error) {
    fs.rmSync(tempRoot, { recursive: true, force: true });
    fail(error.message);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

main();
