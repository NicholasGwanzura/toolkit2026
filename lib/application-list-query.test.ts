import { describe, expect, it } from 'vitest';
import { parseApplicationListQuery } from './application-list-query';

const parse = (qs: string) => parseApplicationListQuery(new URLSearchParams(qs));

describe('parseApplicationListQuery', () => {
  it('Needs Action is open and email confirmed', () => {
    expect(parse('status=open')).toMatchObject({ statuses: ['submitted', 'under-review'], emailState: 'confirmed' });
  });
  it('Awaiting Email Confirmation is open and email unconfirmed', () => {
    expect(parse('status=awaiting-email')).toMatchObject({ statuses: ['submitted', 'under-review'], emailState: 'unconfirmed' });
  });
  it('pending-nou is its own filter and is not part of open', () => {
    expect(parse('status=pending-nou')).toMatchObject({ statuses: ['pending-nou'], emailState: undefined });
    expect(parse('status=open').statuses).not.toContain('pending-nou');
  });
  it('other filters do not look at email state', () => {
    expect(parse('status=approved')).toMatchObject({ statuses: ['approved'], emailState: undefined });
    expect(parse('status=all')).toMatchObject({ statuses: undefined, emailState: undefined });
  });
});
