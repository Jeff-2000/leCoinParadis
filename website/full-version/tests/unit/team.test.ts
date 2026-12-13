import {expect,test} from 'vitest';
import {visibleTeam} from '../../src/config/team';

test('public builds exclude all team members without written consent',()=>{
  const review=visibleTeam(true);
  expect(review).toHaveLength(2);
  expect(review.every(person=>!person.consent&&person.portrait===null&&person.biography===null)).toBe(true);
  expect(visibleTeam(false)).toEqual([]);
});
