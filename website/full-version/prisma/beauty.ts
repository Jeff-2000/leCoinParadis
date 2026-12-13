import {PrismaClient} from '@prisma/client';
import fixtures from '../src/content/beauty-fixtures.json' with {type:'json'};

import wellnessFixtures from '../src/content/wellness-fixtures.json' with {type:'json'};

const db=new PrismaClient();
const day=86_400_000;
const anchor=new Date();
anchor.setUTCHours(0,0,0,0);

try {
  await db.$transaction(async tx=>{
    const station=await tx.bookingResource.create({
      data:{key:'salon-demonstration',kind:'staff',capacity:1},
    });
    for(const slug of new Set(fixtures.map(option=>option.slug))){
      await tx.bookingService.create({data:{
        key:'salon-'+slug, kind:'beauty',
        variants:{create:fixtures.filter(option=>option.slug===slug).map(option=>({
          key:'salon-'+slug+(option.length?'-'+option.length:''),
          resourceKind:'staff',priceBasis:'fixed',priceXof:option.priceXof,
          durationMinutes:option.durationMinutes,bufferMinutes:option.bufferMinutes,
        }))},
      }});
    }
    if(process.env.CP_WELLNESS_REVIEW==='1'){
      for(const {slug,...fixture} of wellnessFixtures){
        const key='wellness-'+slug;
        await tx.bookingService.create({data:{
          key,kind:'wellness',
          variants:{create:{key,resourceKind:'staff',priceBasis:'fixed',...fixture}},
        }});
      }
    }
    await tx.availabilityWindow.createMany({data:Array.from({length:42},(_,i)=>{
      const date=+anchor+day*(i+1);
      return {resourceId:station.id,startsAt:new Date(date+10*3_600_000),endsAt:new Date(date+18*3_600_000)};
    }).filter((_,i)=>i!==2)});
  });
  console.log('Seeded one fictional salon station, four variants and a closed day.');
} finally {
  await db.$disconnect();
}
