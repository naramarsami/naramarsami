import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { practiceWorks } from '../practice-works.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(join(root, name), 'utf8');
const origin = 'https://xn--lg3by0shrak48b.kro.kr';

function jsonLdBlocks(html) {
    return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(match => JSON.parse(match[1]));
}

function visibleText(html) {
    return html
        .replace(/<script[\s\S]*?<\/script>/g, ' ')
        .replace(/<style[\s\S]*?<\/style>/g, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();
}

test('keeps search verification tags and targets the core Korean keywords', () => {
    const html = read('index.html');
    assert.match(html, /<meta name="google-site-verification" content="Urnz-PKEuugAkFm9_QwxiecEGs9LxiBA-0ptUQ4WW9o">/);
    assert.match(html, /<meta name="naver-site-verification" content="87e2406674bbdea0faa5c319810e03c9f2527383">/);

    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.match(title, /훈민정음/);
    assert.match(title, /한글 타자 연습/);
    assert.match(title, /나랏말싸미/);
    for (const pattern of [/<meta property="og:title" content="[^"]*훈민정음[^"]*한글 타자 연습/,
        /<meta property="og:description" content="[^"]*한글·영어 타자 연습/]) {
        assert.match(html, pattern);
    }
    const description = html.match(/<meta name="description" content="([^"]+)">/)[1];
    assert.match(description, /훈민정음/);
    assert.match(description, /한글·영어 타자 연습/);
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)">/)[1], origin + '/');
});

test('publishes connected structured data whose FAQ matches the visible page', () => {
    const html = read('index.html');
    const blocks = jsonLdBlocks(html);
    assert.equal(blocks.length, 1);
    const graph = blocks[0]['@graph'];
    const byType = Object.fromEntries(graph.map(node => [node['@type'], node]));
    for (const type of ['WebSite', 'WebPage', 'WebApplication', 'FAQPage']) {
        assert.ok(byType[type], 'missing ' + type);
    }
    assert.ok(byType.WebSite.alternateName.includes('훈민정음 한글 타자 연습'));
    assert.ok(byType.WebApplication.featureList.length >= 3);
    assert.equal(byType.WebApplication.isAccessibleForFree, true);
    assert.equal(byType.WebApplication.offers.price, '0');
    assert.equal(byType.WebPage.mainEntity['@id'], origin + '/#app');
    assert.equal(byType.WebPage.hasPart['@id'], origin + '/#faq');

    const text = visibleText(html);
    assert.ok(byType.FAQPage.mainEntity.length >= 6);
    for (const question of byType.FAQPage.mainEntity) {
        assert.equal(question['@type'], 'Question');
        assert.ok(text.includes(question.name), 'visible question: ' + question.name);
        assert.ok(text.includes(question.acceptedAnswer.text), 'visible answer: ' + question.name);
    }
});

test('gives the guide and brand pages their own metadata, breadcrumb and FAQ data', () => {
    const about = read('about.html');
    const graph = jsonLdBlocks(about)[0]['@graph'];
    const byType = Object.fromEntries(graph.map(node => [node['@type'], node]));
    for (const type of ['AboutPage', 'BreadcrumbList', 'FAQPage']) {
        assert.ok(byType[type], 'about.html missing ' + type);
    }
    assert.equal(byType.BreadcrumbList.itemListElement.length, 2);
    const text = visibleText(about);
    for (const question of byType.FAQPage.mainEntity) {
        assert.ok(text.includes(question.name), 'visible question: ' + question.name);
        assert.ok(text.includes(question.acceptedAnswer.text), 'visible answer: ' + question.name);
    }
    assert.match(about, /<meta name="robots" content="index, follow, max-snippet:-1">/);
    assert.match(about, /<link rel="canonical" href="https:\/\/xn--lg3by0shrak48b\.kro\.kr\/about\.html">/);

    const brand = read('brand.html');
    const brandTypes = jsonLdBlocks(brand)[0]['@graph'].map(node => node['@type']);
    assert.deepEqual(brandTypes, ['WebPage', 'BreadcrumbList']);
    assert.match(brand, /<meta name="robots" content="index, follow, max-snippet:-1">/);
    assert.match(brand, /<meta property="og:title" content="[^"]+">/);
});

test('opens the site to AI crawlers and points them to llms.txt', () => {
    const robots = read('robots.txt');
    for (const agent of ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Yeti']) {
        assert.match(robots, new RegExp('User-agent: ' + agent + '\\n'));
    }
    assert.match(robots, /User-agent: \*\nAllow: \//);
    assert.match(robots, /Sitemap: https:\/\/xn--lg3by0shrak48b\.kro\.kr\/sitemap\.xml/);
    assert.match(robots, /\/llms\.txt/);

    const llms = read('llms.txt');
    assert.match(llms, /^# .+\n\n> .+/);
    for (const { work } of practiceWorks) {
        assert.ok(llms.includes('/works/' + work.slug + '/'), 'llms.txt missing ' + work.slug);
        assert.ok(read('llms-full.txt').includes('/works/' + work.slug + '/'), 'llms-full.txt missing ' + work.slug);
    }
    assert.match(llms, /18편/);
    assert.match(llms, /자주 묻는 질문/);
    assert.match(read('llms-full.txt'), /타수와 정확도 계산 기준/);
});

test('copies llms.txt, llms-full.txt and the favicon into the GitHub Pages artifact', () => {
    const workflow = read('.github/workflows/deploy.yml');
    assert.match(workflow, /cp robots\.txt .* llms\.txt llms-full\.txt _site\//);
    assert.match(workflow, /favicon\.svg _site\//);
    assert.match(read('favicon.svg'), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    for (const file of ['index.html', 'about.html', 'brand.html']) {
        assert.match(read(file), /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
    }
});

test('builds a detail page and sitemap entry for every practice work', () => {
    const output = mkdtempSync(join(tmpdir(), 'naramarsami-seo-'));
    try {
        execFileSync(process.execPath, ['scripts/build-search-pages.mjs', output], { cwd: root });
        const sitemap = readFileSync(join(output, 'sitemap.xml'), 'utf8');
        const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
        assert.equal(new Set(locations).size, locations.length);
        assert.equal(locations.length, practiceWorks.length + 4);

        for (const file of ['/', '/about.html', '/brand.html']) {
            assert.ok(locations.includes(origin + file));
        }
        assert.match(sitemap, /<url><loc>https:\/\/xn--lg3by0shrak48b\.kro\.kr\/<\/loc><lastmod>2026-12-21<\/lastmod><\/url>/);
        assert.match(sitemap, /<url><loc>https:\/\/xn--lg3by0shrak48b\.kro\.kr\/about\.html<\/loc><lastmod>2026-12-21<\/lastmod><\/url>/);

        const catalog = readFileSync(join(output, 'works', 'index.html'), 'utf8');
        assert.match(catalog, /훈민정음/);
        for (const { work, mode } of practiceWorks) {
            const url = origin + '/works/' + work.slug + '/';
            assert.ok(locations.includes(url), 'sitemap missing ' + url);
            const file = join(output, 'works', work.slug, 'index.html');
            assert.ok(existsSync(file), 'missing page ' + work.slug);
            const html = readFileSync(file, 'utf8');
            assert.ok(catalog.includes('href="/works/' + work.slug + '/"'));
            assert.ok(html.includes('<link rel="canonical" href="' + url + '">'));
            assert.ok(html.includes('/?work=' + encodeURIComponent(work.slug)));
            assert.ok(html.includes('이 작품으로 연습하기'));
            assert.match(html, /<meta name="robots" content="index, follow, max-snippet:-1">/);
            assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
            const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
            assert.equal(graph[0]['@type'], 'WebPage');
            assert.equal(graph[0].url, url);
            assert.equal(graph[0].isPartOf['@id'], origin + '/#website');
            assert.equal(graph[1]['@type'], 'BreadcrumbList');
            assert.equal(graph[1].itemListElement.length, 3);
            assert.equal(graph[0].about.inLanguage, mode === 'en' ? 'en' : 'ko');
            // Every internal link on the generated page resolves to a deployed file.
            for (const [, href] of html.matchAll(/href="(\/[^"]*)"/g)) {
                const path = href.split(/[?#]/)[0];
                if (path === '/') continue;
                assert.ok(existsSync(join(output, path.slice(1))) || existsSync(join(root, path.slice(1))),
                    'broken link ' + href + ' in ' + work.slug);
            }
        }
    } finally {
        rmSync(output, { recursive: true, force: true });
    }
});
