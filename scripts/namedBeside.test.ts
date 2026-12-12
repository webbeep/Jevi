import assert from 'node:assert/strict';
import { test } from 'node:test';
import { priceReply } from '../server/priceAnswer.ts';
import { nameBeside, namedBeside, pagesFromVendor } from '../server/pricePages.ts';
import type { VendorPage } from '../server/vendorCatalog.ts';

const vendor: VendorPage = { id: 'linear', names: ['Linear'], url: 'https://linear.app/pricing', hosts: ['linear.app'], path: '/pricing' };

test('the name beside a price is the nearest plan, not a farther heading', () => {
  assert.equal(nameBeside('Get started Basic '), 'Basic');
  assert.equal(nameBeside('Git Large File Storage '), 'Git Large File Storage');
  assert.equal(nameBeside('AI assistant '), 'AI assistant');
  assert.equal(nameBeside('Teams Add Notetaker & Callie '), 'Teams Notetaker Callie');
  assert.equal(nameBeside('Starter Get started with video communication '), 'Starter');
  assert.equal(nameBeside('Business is available at '), 'Business');
});

test('a price keeps the name printed beside it, including zero and a yearly rate', async () => {
  const html = [
    'Free $0 Free for everyone',
    'Basic $10 per user/month',
    'Business $16 per user/month',
    'Large File Storage $5 per month for 50 GB',
    'Hobby $0 /mo',
    'Personal plan $9 Included credits',
    'Team plan is available for $20/user/month when billed annually.',
    'Business is available at $45/user/month when billed annually.',
    'collaboration $29 per user/month, billed annually Buy Premium',
    'Teams $13 /seat/mo',
    'Teams Add Notetaker & Callie $16 /seat/mo',
    'AI assistant $20 / seat / month',
    'Codespaces Starting at $0.18 per hour',
  ].join('. ');
  const pages = await pagesFromVendor(vendor, html, '2026-12-09');
  const hero = (question: string) => priceReply(question, pages)?.hero;
  assert.equal(hero('What is the Linear Basic price per user per month?'), '$10');
  assert.equal(hero('What is the Linear Business price per user per month?'), '$16');
  assert.equal(hero('What is the Linear Git Large File Storage price per month?'), '$5');
  assert.equal(hero('What is the Linear Hobby price per month?'), '$0');
  assert.equal(hero('What is the Linear Personal plan price?'), '$9');
  assert.equal(hero('What is the Linear Business price per user per month when billed annually?'), '$45');
  assert.equal(hero('What is the Linear Premium price per user per month billed annually?'), '$29');
  assert.equal(hero('What is the Linear Teams Notetaker price per seat per month?'), '$16');
  assert.equal(hero('What is the Linear AI assistant price per seat per month?'), '$20');
  assert.equal(hero('What is the Linear Free plan price?'), '$0');
  assert.equal(pages.some((page) => page.amount === 0.18), false);
  const beside = namedBeside(html).map((row) => row.plan);
  assert.equal(beside.includes('Basic'), true);
  assert.equal(beside.includes('Premium'), true);
});
