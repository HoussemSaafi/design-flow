export type ProductName = 'Rationale' | 'PromptPerfect' | 'SceneXplain' | 'JinaChat' | 'BestBanner';
export interface Product {
  name: ProductName;
  hubbleIda: string,
  iconLight: string;
  iconDark: string;
  url: string;
  features: {
    name: 'freeTrial' | 'uiAccess' | 'mobileFriendly' | 'apiAccess' | 'hotUsage' | 'newSoftware';
    icon: string;
  }[];
}

export const allProducts: Product[] = [
    {
      name: 'Rationale',
      hubbleIda: 'rationale',
      iconLight: 'Rationale-light.svg',
      iconDark: 'Rationale-dark.svg',
      url: 'https://rationale.jina.ai',
      features: [
        {
          name: 'freeTrial',
          icon: 'loyalty',
        },
        {
          name: 'uiAccess',
          icon: 'desktop_windows'
        },
        {
          name: 'mobileFriendly',
          icon: 'smartphone'
        },
        {
          name: 'apiAccess',
          icon: 'code'
        }
      ]
    },
    {
      name: 'PromptPerfect',
      hubbleIda: 'promptperfect',
      iconLight: 'PromptPerfect-light.svg',
      iconDark: 'PromptPerfect-dark.svg',
      url: 'https://promptperfect.jina.ai',
      features: [
        {
          name: 'freeTrial',
          icon: 'loyalty',
        },
        {
          name: 'uiAccess',
          icon: 'desktop_windows'
        },
        {
          name: 'mobileFriendly',
          icon: 'smartphone'
        },
        {
          name: 'apiAccess',
          icon: 'code'
        },
        {
          name: 'hotUsage',
          icon: 'whatshot'
        }
      ]
    },
    {
      name: 'SceneXplain',
      hubbleIda: 'scenex',
      iconLight: 'SceneX - Light.svg',
      iconDark: 'SceneX - Dark.svg',
      url: 'https://scenex.jina.ai',
      features: [
        {
          name: 'freeTrial',
          icon: 'loyalty',
        },
        {
          name: 'uiAccess',
          icon: 'desktop_windows'
        },
        {
          name: 'mobileFriendly',
          icon: 'smartphone'
        },
        {
          name: 'apiAccess',
          icon: 'code'
        },
        {
          name: 'newSoftware',
          icon: 'new_releases'
        }
      ]
    },
    {
      name: 'JinaChat',
      hubbleIda: 'ensemble',
      iconLight: 'JinaChat - Light.svg',
      iconDark: 'JinaChat - Dark.svg',
      url: 'https://chat.jina.ai',
      features: [
        {
          name: 'freeTrial',
          icon: 'loyalty',
        },
        {
          name: 'uiAccess',
          icon: 'desktop_windows'
        },
        {
          name: 'mobileFriendly',
          icon: 'smartphone'
        },
        {
          name: 'apiAccess',
          icon: 'code'
        },
        {
          name: 'newSoftware',
          icon: 'new_releases'
        }
      ]
    },
    {
      name: 'BestBanner',
      hubbleIda: 'bestbanner',
      iconLight: 'bestbanner-light.svg',
      iconDark: 'bestbanner-dark.svg',
      url: 'https://bestbanner.jina.ai',
      features: [
        {
          name: 'freeTrial',
          icon: 'loyalty'
        },
        {
          name: 'uiAccess',
          icon: 'desktop_windows'
        },
        {
          name: 'mobileFriendly',
          icon: 'smartphone'
        },
        {
          name: 'apiAccess',
          icon: 'code'
        },
        {
          name: 'newSoftware',
          icon: 'new_releases'
        }
      ]
    }
  ]