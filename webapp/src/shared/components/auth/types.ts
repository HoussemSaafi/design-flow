// partner logos
import SevenDish from 'src/shared/assets/brand-logos/logo-7dish.png';
import Airbnb from 'src/shared/assets/brand-logos/logo-Airbnb.svg';
import Algomo from 'src/shared/assets/brand-logos/logo-algomo.svg';
import Amazon from 'src/shared/assets/brand-logos/logo-Amazon.svg';
import BetterStudy from 'src/shared/assets/brand-logos/logo-BetterStudy.png';
import BostonConsultingGroup from 'src/shared/assets/brand-logos/logo-Boston_Consulting_Group.svg';
import Canva from 'src/shared/assets/brand-logos/logo-Canva.svg';
import Compass from 'src/shared/assets/brand-logos/logo-Compass.svg';
import Datayes from 'src/shared/assets/brand-logos/logo-datayes.png';
import Deloitte from 'src/shared/assets/brand-logos/logo-deloitte.svg';
import DW from 'src/shared/assets/brand-logos/logo-DW.svg';
import EcoPlants from 'src/shared/assets/brand-logos/logo-EcoPlants.png';
import Farfetch from 'src/shared/assets/brand-logos/logo-Farfetch.svg';
import Hflmedia from 'src/shared/assets/brand-logos/logo-hflmedia.png';
import Holidu from 'src/shared/assets/brand-logos/logo-Holidu.svg';
import HuForce from 'src/shared/assets/brand-logos/logo-HuForce.svg';
import Infineon from 'src/shared/assets/brand-logos/logo-Infineon.svg';
import Intel from 'src/shared/assets/brand-logos/logo-Intel.svg';
import LOreal from 'src/shared/assets/brand-logos/logo-L\'Oréal.svg';
import LottieFiles from 'src/shared/assets/brand-logos/logo-LottieFiles.svg';
import Masernet from 'src/shared/assets/brand-logos/logo-masernet.png';
import McKinsey from 'src/shared/assets/brand-logos/logo-McKinsey.svg';
import Microsoft from 'src/shared/assets/brand-logos/logo-Microsoft.svg';
import MM1 from 'src/shared/assets/brand-logos/logo-mm1.svg';
import MongoDB from 'src/shared/assets/brand-logos/logo-mongodb.svg';
import Myntor from 'src/shared/assets/brand-logos/logo-myntor.png';
import Oiga from 'src/shared/assets/brand-logos/logo-oiga.svg';
import Openart from 'src/shared/assets/brand-logos/logo-openart.png';
import PaloAltoNetworks from 'src/shared/assets/brand-logos/logo-Palo_Alto_Networks.svg';
import Pinhome from 'src/shared/assets/brand-logos/logo-pinhome.svg';
import Pitch from 'src/shared/assets/brand-logos/logo-Pitch.svg';
import Pwc from 'src/shared/assets/brand-logos/logo-PwC.svg';
import Salesforce from 'src/shared/assets/brand-logos/logo-salesforce.svg';
import Salezilla from 'src/shared/assets/brand-logos/logo-salezilla.png';
import Shopee from 'src/shared/assets/brand-logos/logo-Shopee.svg';
import Shopify from 'src/shared/assets/brand-logos/logo-Shopify.svg';
import SopraSteria from 'src/shared/assets/brand-logos/logo-Sopra_Steria.svg';
import Spendesk from 'src/shared/assets/brand-logos/logo-spendesk.svg';
import StabilityAI from 'src/shared/assets/brand-logos/logo-stability_ai.svg';
import Talabat from 'src/shared/assets/brand-logos/logo-Talabat.svg';
import Tencent from 'src/shared/assets/brand-logos/logo-Tencent.svg';
import Tezign from 'src/shared/assets/brand-logos/logo-tezign.png';
import Thoughtworks from 'src/shared/assets/brand-logos/logo-thoughtworks.svg';
import Tongheshantian from 'src/shared/assets/brand-logos/logo-tongheshantian.png';
import Travelperk from 'src/shared/assets/brand-logos/logo-Travelperk.svg';
import Uizard from 'src/shared/assets/brand-logos/logo-uizard.svg';
import Wordlift from 'src/shared/assets/brand-logos/logo-wordlift.svg';
import Yahaha from 'src/shared/assets/brand-logos/logo-yahaha.svg';
import Zalando from 'src/shared/assets/brand-logos/logo-Zalando.svg';
import Zoho from 'src/shared/assets/brand-logos/logo-zoho.svg';

export const enum AUTH_METHOD {
  google = 'google',
  github = 'github',
  twitter = 'twitter',
  facebook = 'facebook',
  microsoft = 'microsoft',
  apple = 'apple',
  yahoo = 'yahoo',
  wechat = 'wechat',
  email = 'email',
}

export const enum AUTH_MODE {
  login,
  email_login,
  reset_pwd,
}

export const enum AUTH_EVENT {
  login = 'login',
  sign_up = 'sign_up',
  reset = 'reset',
}

export const enum AUTH_EVENT_STATUS {
  success = 'success',
  error =  'error',
  pending = 'pending',
};

export interface AuthEvent {
  type: AUTH_EVENT;
  status: AUTH_EVENT_STATUS;
  message?: string;
  data?: any;
  method?: string;
}


export const PARTNER_LOGOS = {
  SevenDish,
  Airbnb,
  Algomo,
  Amazon,
  BetterStudy,
  Canva,
  BostonConsultingGroup,
  Compass,
  Datayes,
  Deloitte,
  DW,
  EcoPlants,
  Farfetch,
  Hflmedia,
  Holidu,
  HuForce,
  Infineon,
  Intel,
  LOreal,
  LottieFiles,
  Masernet,
  McKinsey,
  Microsoft,
  MM1,
  MongoDB,
  Myntor,
  Oiga,
  Openart,
  PaloAltoNetworks,
  Pinhome,
  Pitch,
  Pwc,
  Salesforce,
  Salezilla,
  Shopee,
  Shopify,
  SopraSteria,
  Spendesk,
  StabilityAI,
  Talabat,
  Tencent,
  Tezign,
  Thoughtworks,
  Tongheshantian,
  Travelperk,
  Uizard,
  Wordlift,
  Yahaha,
  Zalando,
  Zoho,
};
