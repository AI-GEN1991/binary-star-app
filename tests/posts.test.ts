import { describe, expect, it } from 'vitest';
import { lecture, sessionOf, versions } from '../src/data/content';
import { lessonOf } from '../src/lib/path';
import { findPosts, POSTS } from '../src/lib/posts';

describe('From our posts', () => {
  it('has a real video for every poster, once', () => {
    expect(new Set(POSTS.map((p) => p[1])).size).toBe(POSTS.length);
    for (const [title, id, reel, full] of POSTS) {
      expect(title).toBeTruthy(); expect(lecture(id).title).toBeTruthy();
      expect(reel).toMatch(/^([\w-]{11})?$/); expect([0, 1]).toContain(full);
    }
  });
  it('can play every poster’s video in the app, inside a real lesson', () => {
    for (const [, id] of POSTS) { expect(versions(sessionOf(id)).map((v) => v.id)).toContain(id); expect(lessonOf(id)).toMatch(/^\/course\/.+\/[\w-]{11}$/); }
  });
  it('finds a poster by its words, whatever the signs', () => {
    expect(findPosts('average lie')[0][0]).toBe('Can an average lie?');
    expect(findPosts('CAN AN AVERAGE LIE??')).toHaveLength(1);
    expect(findPosts('zzzz')).toHaveLength(0);
    expect(findPosts('  ')).toHaveLength(POSTS.length);
  });
});
