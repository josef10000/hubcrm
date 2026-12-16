import { expect, it } from 'vitest';
import { initialOfficeConfiguration, readSharedOfficeConfiguration, sharedOfficePayload } from '../office/officeConfiguration';
import { readAppearance } from './wardrobe';
import { officeAppearance } from './HabblaudCharacter';

it('round-trips custom clothes and accessories across the shared Office configuration', () => {
  const appearance = { watch:true, costume:'santa', hairStyle:'bun', topAccent:'#cc3311', lanyard:null, gesture:'lively' } as const;
  const config = {...initialOfficeConfiguration, agents:[{...initialOfficeConfiguration.agents[0], appearance}]};
  expect(readSharedOfficeConfiguration(sharedOfficePayload(config))?.agents[0].appearance).toEqual(appearance);
});

it('ignores unknown, malformed or inherited customization values', () => {
  expect(readAppearance({hairStyle:'constructor',hair:'red',watch:1,accessory:'glasses',height:'xx',pattern:'check',role:'Admin'})).toEqual({accessory:'glasses',pattern:'check'});
});

it('applies custom overrides before opt-in seasonal layers, keeping the original selection', () => {
  const options = {seasonal:true, topStyle:'sweater', accessory:'glasses'} as const;
  const render = (degrees:number) => officeAppearance(1,'#ffcc33',options,'Noah',degrees);
  expect(officeAppearance(1,'#ffcc33',undefined,'Noah',30)).toMatchObject({accessory:'headphones', topStyle:'hoodie'});
  expect(render(16).topStyle).toBe('jacket');
  expect(render(27).topStyle).toBe('tshirt');
  expect(render(17)).toMatchObject({topStyle:'sweater', accessory:'glasses'});
  expect(render(26).topStyle).toBe('sweater');
});
