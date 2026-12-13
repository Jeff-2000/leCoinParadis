import { expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import limits from '../../budgets.json';

function run(script: string, cwd: string, ...args: string[]) {
  return spawnSync(process.execPath,[resolve('scripts',script), ...args],{cwd,encoding:'utf8'});
}

it('fails the build when a compressed chunk exceeds the JS budget', () => {
  const dir = mkdtempSync(resolve(tmpdir(),'cp-size-'));
  try {
    mkdirSync(resolve(dir,'.next/server/app'), {recursive:true});
    mkdirSync(resolve(dir,'.next/static'), {recursive:true});
    for (const locale of ['fr','en']) {
      writeFileSync(resolve(dir,'.next/server/app',locale+'.html'),'<script src="/_next/static/app.js"></script>');
    }
    const chunk = resolve(dir,'.next/static/app.js');
    copyFileSync('budgets.json',resolve(dir,'budgets.json'));
    writeFileSync(chunk,'void 0');
    expect(run('check-size.mjs',dir).status).toBe(0);
    writeFileSync(resolve(dir,'budgets.json'),JSON.stringify({...limits,jsKiB:0}));
    const result = run('check-size.mjs',dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Initial JS budget');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
},20_000);

it('rejects accidental edits to generated output', () => {
  const dir = mkdtempSync(resolve(tmpdir(),'cp-drift-'));
  try {
    expect(run('figma/generate.mjs',dir).status).toBe(0);
    expect(run('figma/generate.mjs',dir,'--check').status).toBe(0);
    writeFileSync(resolve(dir,'src/i18n/generated/en.json'),'{}');
    const result = run('figma/generate.mjs',dir,'--check');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Generated file differs');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
});
