import { describe, expect, it } from 'vitest';
import { lecture } from '../src/data/content';
import { findPosts, POSTS } from '../src/pages/Posts';

describe('From our posts', () => {
  it('has a real video for every poster, once', () => {
    expect(new Set(POSTS.map((p) => p[1])).size).toBe(POSTS.length);
    for (const [title, id, reel, full] of POSTS) {
      expect(title).toBeTruthy(); expect(lecture(id).title).toBeTruthy();
      expect(reel).toMatch(/^([\w-]{11})?$/); expect([0, 1]).toContain(full);
    }
  });
  it('finds a poster by its words, whatever the signs', () => {
    expect(findPosts('average lie')[0][0]).toBe('Can an average lie?');
    expect(findPosts('CAN AN AVERAGE LIE??')).toHaveLength(1);
    expect(findPosts('zzzz')).toHaveLength(0);
    expect(findPosts('  ')).toHaveLength(POSTS.length);
  });
});
