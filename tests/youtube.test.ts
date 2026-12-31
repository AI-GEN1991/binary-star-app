import { describe, expect, it } from 'vitest';
import { brief, counts, fresh, Live, onYouTube } from '../src/lib/youtube';

const d: Live = { at: 1000, likes: { a: 1, b: 1200, z: 0 }, count: { a: 2, z: 0 }, comments: {} };
describe('likes and comments from YouTube', () => {
  it('says what YouTube shows, and nothing it hides', () => {
    expect(counts(d, 'a')).toBe('1 like · 2 comments');
    expect(counts(d, 'b')).toBe('1,200 likes');
    expect(counts(d, 'z')).toBe('0 likes · 0 comments');
    expect(counts(d, 'none')).toBe('');
    expect(counts(null, 'a')).toBe('');
  });
  it('has one short number beside a video', () => {
    expect(brief(d, 'a')).toEqual(['1\u00a0like', '2 comments']);
    expect(brief(d, 'b')).toEqual(['1.2K\u00a0likes', '']);
    expect(brief(d, 'none')).toEqual(['', '']);
  });
  it('drops anything older than 30 days, or broken', () => {
    expect(fresh(d, 1000 + 29 * 86400e3)).toBe(d);
    expect(fresh(d, 1000 + 31 * 86400e3)).toBeNull();
    expect(fresh({ at: 5 } as Live, 6)).toBeNull();
    expect(fresh(null)).toBeNull();
  });
  it('links to the video, or straight to a comment', () => {
    expect(onYouTube('abc')).toBe('https://www.youtube.com/watch?v=abc');
    expect(onYouTube('abc', 'x&y')).toBe('https://www.youtube.com/watch?v=abc&lc=x%26y');
  });
});
