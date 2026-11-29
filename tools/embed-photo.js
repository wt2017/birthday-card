#!/usr/bin/env node
/**
 * 把女儿的照片嵌入邀请函，生成可直接发送/上传的单文件 HTML。
 *
 * 用法：
 *   node tools/embed-photo.js 照片.jpg
 *   node tools/embed-photo.js 照片.png 输出文件.html
 *
 * 生成的文件不依赖 photo.jpg，适合微信内打开、静态托管或作为附件发送。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_HTML = path.join(ROOT, 'index.html');
const DEFAULT_OUT = path.join(ROOT, 'index-single.html');

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

function fail(message) {
  console.error('\n✗ ' + message + '\n');
  process.exit(1);
}

const input = process.argv[2];
const output = process.argv[3] ? path.resolve(process.argv[3]) : DEFAULT_OUT;

if (!input) {
  console.log('\n用法：node tools/embed-photo.js <照片路径> [输出文件]\n');
  console.log('示例：node tools/embed-photo.js C:\\Users\\me\\Pictures\\youleyuan.jpg\n');
  process.exit(0);
}

const photoPath = path.resolve(input.replace(/^["']|["']$/g, ''));
if (!fs.existsSync(photoPath)) fail('找不到照片文件：' + photoPath);

const ext = path.extname(photoPath).toLowerCase();
const mime = MIME[ext];
if (!mime) fail('照片格式暂不支持（' + (ext || '无扩展名') + '）。请使用 JPG、PNG 或 WebP。');

const stat = fs.statSync(photoPath);
if (!stat.isFile()) fail('这不是一个文件：' + photoPath);
if (stat.size === 0) fail('照片文件是空的：' + photoPath);
if (stat.size > 8 * 1024 * 1024) fail('照片超过 8MB，微信里打开会很慢。请先压缩到 2MB 以内。');
if (stat.size > 2.5 * 1024 * 1024) {
  console.warn('\n⚠ 照片约 ' + (stat.size / 1024 / 1024).toFixed(1) + 'MB，嵌入后约 ' +
    (stat.size * 1.34 / 1024 / 1024).toFixed(1) + 'MB。建议压缩到 1MB 左右，微信打开更快。');
}

if (!fs.existsSync(SOURCE_HTML)) fail('找不到 index.html：' + SOURCE_HTML);

const html = fs.readFileSync(SOURCE_HTML, 'utf8');
const needle = 'src="photo.jpg"';
if (html.indexOf(needle) === -1) {
  fail('index.html 中找不到 src="photo.jpg"，无法嵌入照片。若已手动改过照片引用，请恢复后再运行。');
}

const base64 = fs.readFileSync(photoPath).toString('base64');
const dataUri = 'src="data:' + mime + ';base64,' + base64 + '"';
const result = html.replace(needle, dataUri);
fs.writeFileSync(output, result, 'utf8');

const sizeMB = Buffer.byteLength(result, 'utf8') / 1024 / 1024;
console.log('\n✓ 已生成单文件邀请函：' + output);
console.log('  文件大小：' + sizeMB.toFixed(2) + 'MB');
console.log('\n下一步：');
console.log('  1. 直接双击打开，确认照片显示正常；');
console.log('  2. 将它重命名为 index.html 后上传到静态托管，即可在微信里以链接分享；');
console.log('  3. 作为文件发送到微信时，对方需选择“用其他应用打开”才能浏览，链接分享更稳妥。\n');
