const goodMidJourneyPrompts = [
    {
        prompts: [
            {
                prompt: `A giant lidless eye floating over a hexagonal crater, sky - blue ultramarine indigo moss - green red orange pink, as painted by asuf hanuka and Etel Adnan and Robert Motherwell, Pop art editorial illustration, contrasting stripes, simple forms`, weight: 1.4
            },
            {
                prompt: `Phosphorus lights reflecting in puddles on a concrete floor, topographical lines, sky - blue ultramarine indigo moss - green red yellow pink, contrasting stripes, as painted by Rothko and asaf hanuka, Pop art illustration, low detail vector art`,
                weight: 1,
            },
            {
                prompt: `Circuit board with hexagonal structures, hexagonal, topography lines, sky - blue ultramarine indigo moss - green red yellow pink, as painted by William Turner and asaf hanuka and sparth, oilpaint Pop art illustration, low detail vector art`,
                weight: 0.7
            },
            {
                prompt: `Exhibition, room, furniture`,
                weight: -0.5
            },
            {
                prompt: `Flower, petals, plant, person`,
                weight: -0.5
            }
        ],
        ar: '4:5',
    },
    {
        prompts: [
            { weight: 1, prompt: `A 2d minimal logo for a pencil, ` },
            { weight: -0.5, prompt: `Background shading detail fonts numbers text` }
        ],
        ar: '1:1',
    },
    {
        prompts: [
            { weight: 1, prompt: `portrait photograph of Madison Beer as Pocahontas, young beautiful native american woman, perfect symmetrical face, feather jewelry, traditional handmade dress, armed female hunter warrior, wild west environment, Utah landscape, ultra realistic, concept art, elegant, intricate, highly detailed, depth of field, professionally color graded, 8k, art by artgerm and greg rutkowski and alphonse mucha` },
        ],
        ar: '3:4',
    },
    {
        prompts: [
            { weight: 1, prompt: `valley, fairytale treehouse village covered, matte painting, highly detailed, dynamic lighting, cinematic, realism, realistic, photo real, sunset,detailed, high contrast, denoised, centered, michael whelan` },
        ],
        ar: '4:3',
    },
    {
        prompts: [
            { weight: 1, prompt: `magic spell book sitting on a table in the catacombs, hypermaximalist, insanely detailed and intricate, octane render, unreal engine, 8k, by greg rutkowski and Peter Mohrbacher and magali villeneuve` },
        ],
        ar: '1:1',
    },
    {
        prompts: [
            { weight: 1, prompt: `Translucent matte material，Mainly white、orange、greenand blue，Concept stream of consciousness, color, momentum, beautiful, rich, wonderful, new, transmutation, create a beautiful and rich atmosphere, novelty, C4D, display the richness of platform resources and marketing capabilities, super fine, fuzzy and dreamy, color plane surreal And ethereal, surreal dreamscape, ethereal, multi - layered, foreground, vista, psychedelic surreal art, surreal psychedelic design, dreamy art style, illusion psychedelic art, psychedelic art style, psychedelic art, 4k` }
        ],
        ar: '16:9',
    },
    {
        prompts: [
            { weight: 1, prompt: `Starvation black monster wolves with red eyes, fight in the ice age Scenery, : concept art::1 cyberpunk::1 splatter paint::1 wide angle lens::2 Zdzislaw Beksinski style, and a little prince boy  walks to the Shining Ethereum shape sun, in winter storm, ultra detailed` },
            { weight: 1, prompt: `concept art` },
            { weight: 1, prompt: `cyberpunk` },
            { weight: 1, prompt: `splatter paint` },
            { weight: 2, prompt: `wide angle lens` },
            { weight: 1, prompt: `Zdzislaw Beksinski style, and a little prince boy  walks to the Shining Ethereum shape sun, in winter storm, ultra detailed` },
        ],
        ar: '4:3',
    },
    {
        prompts: [
            { weight: 1, prompt: `A mountain lake, reflections, majestic sky, as painted by sebastiano ricci and Sergei Parajanov and Roberto Ferri and Saul Leiter` },
            { weight: -0.5, prompt: `Sandy Welch, photo` }
        ],
        ar: '4:5',
        style: 'raw',
    },
    {
        prompts: [
            { weight: 1, prompt: `Extreme close - up photography of a cat's facial profile, well lit, rim lighting` }
        ],
        ar: '9:16',
    },
    {
        prompts: [
            { weight: 1, prompt: `The modern minimalist style, superflat bookcase in a study room, the color of Morandi, soft furnishings in the space, high - quality photos, UHD` }
        ],
        ar: '3:4',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `Generate a photorealistic image of a brochure for a tech company. The brochure should have a clean, minimalist design with a color scheme of vibrant reds and whites to highlight the company's logo. It should include elements such as simple line drawings of tech devices, icons representing different services, and professional photos of the team. Use photo hyper - realism, highly detailed, and high - resolution 16k.`
            }
        ],
        ar: '16:9',
        style: 'raw',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `A salmon - colored bear stands near Tower Bridge. RAW photo`
            }
        ],
        ar: '16:9',
        style: 'raw',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `White paint, beautiful and expressive, modern simple abstract minimalist, imaginative, symbolic, boho, black background`
            }
        ],
        ar: '2:3',
        style: 'raw',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `A sunny beach, reflection photography, Pre - Raphaelites, 64K, HDR`
            }
        ],
        ar: '1:1',
    },
    {
        prompts: [
            {
                weight: 1,
                prompt: `Movie poster, artwork, concept art, high detail, traditional chinese temple, old temple, hills of Ninh Binh, trees and bamboo in the background`
            }
        ],
        ar: '1:1',
    },
    {
        prompts: [
            {
                weight: 1,
                prompt: `A panda cub bear drinking boba tea, in the style of artgerm, edogawa ranpo, studyblr, jerry pinkney, high resolution, dotted, loose and fluid`,
            }
        ],
        ar: '9:16',
        variant: 'niji',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `De stijl style, simple, blod line, minimal vector style, cute girl, UHD, super detail`
            }
        ],
        ar: '9:18',
        variant: 'niji',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `A cartoon Shiba Inu stands up with a smile and waves to beckon someone over, digital drawing cartoon sticker of a curious Shiba Inu, with cute dog ears and an inquisitive expression. The sticker has a whimsical Ghibli - inspired design, with a black border and a flat texture cartoon style. The Shiba Inu is portrayed as being lean and agile, with a compact body design. The sticker has a transparent background and is rendered in 2D, using the niji filter with a version of 5 and quality of 5`,
            }
        ],
        ar: '1:1',
        variant: 'niji',
    },
    {
        prompts: [
            {
                weight: 1, prompt: `Cute little boy with short hair, emoticon package, 9 emoticons, emoticon Symbol table, multiple postures and expressions, anthropomorphic style, Disney style, black strokes, different emotions, multiple poss and expressions, 8k 180 180`
            }
        ],
        ar: '1:1',
        variant: 'niji',
        style: 'cute',
    },
    {
        prompts: [
            {
                weight: 1,
                prompt: `Tsukino Usagi from "Sailor moon" by TOEI ANIMATION CO. , LTD, close - up, full - frame camera, exaggerated movements, bright colors, animated lines, HD, background blurred`
            }
        ],
        ar: '16:9',
        variant: 'niji',
        style: 'scenic',
    },
    {
        prompts: [
            {
                weight: 1,
                prompt: `Nightlife and neon lights in a steampunk city, bright vaporwave, sepia skyblue ultramarine orange gold crimson pink peach bleached - bone, in the style of a blurry photography, as painted by sparth and etel adnan and Rothko, blurry hazy fog, 35mm`
            },
            {
                weight: 1,
                prompt: `Leylines and phosphorus lights reflecting in puddles on a concrete floor, sepia black, contrasting beams in indigo crimson fuchsia, as painted by William Turner and etel adnan, blurry hazy fog, 35mm`,
            },
            {
                weight: 0.8,
                prompt: `Airships flowing over a gargantuan city at night, contrasting grain in vibrant pastel tones, as painted by William Turner and rothko, oilpaint brushstrokes, hazy foggy, 35mm, in the style of a blurry photograph`,
            },
            {
                weight: -0.5,
                prompt: `Mountains, holi festival`,
            }
        ],
        ar: '4:5',
    },
    {
        prompts: [
            {
                weight: 0.5,
                prompt: `cilado style Thin - film interference caustic with modern AI Aubrey Beardsley LaLa faint glow`,
            },
            {
                weight: 1,
                prompt: `Pastel watercolor on a unique line drawing drawn with thick lines of gold leaf A bright witch with round eyes like a kitten Wonderful life, life! Turbulence A nostalgic world heritage - class masterpiece Precision drawing`,
            },
            {
                weight: -0.5,
                prompt: `Missing fingers, characters, logo, sign, 3D, arknights, 🐓🥤🍔 🐲`,
            },
        ],
        ar: '9:16',
        variant: 'niji',
    },

];

export default goodMidJourneyPrompts;