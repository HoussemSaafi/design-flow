const goodStableDiffusionPrompts = [
    {
        prompts: [
            { prompt: `extreme detail, 8k, ultra quality, masterpiece, depth of field, octane render, smooth lighting, illustration, photorealistic, intricate sharp details, dramatic lighting, overgrown background, volumetric lighting, incredibly detailed scales, incredibly detailed eyes, an incredibly detailed close up view of the head of a majestic quadrupedal hatchling dragon,`, weight: 1 },
            { prompt: `rain`, weight: 4 },
            { prompt: `pours down from the clouds, the`, weight: 1 },
            { prompt: `scales are wet`, weight: 3 },
            { prompt: `and`, weight: 1 },
            { prompt: `dripping with water,`, weight: 6 },
            { prompt: `rainbow colored light shines on their reflective scales, rays of sunlight beam from the sky through the clouds, their eyes reflect a beautiful landscape, small horns, a`, weight: 6 },
            { prompt: `one eye,`, weight: 2 },
            { prompt: `one nose, detailed mouth, detailed fangs, stripes on scales,`, weight: 1 },
            { prompt: `sunny, low-resolution depiction, basic quality, uninspired, flat lighting`, weight: -1 },
        ],
    },
    {
        prompts: [
            { prompt: `masterpiece, best quality, 1girl, solo,`, weight: 1 },
            { prompt: `natural skin texture, realistic eye and face details,`, weight: 6 },
            { prompt: `dark,`, weight: 5 },
            { prompt: `deep shadow, extremely detailed lady, detailed eyes and face, piercing eyes, red lipstick, no black eyeliners, detailed goth clothing, ponytails, black hair, Nikon d850 film, hyper-realistic, real-life texture, dramatic, lighting, unreal engine,`, weight: 1 },
            { prompt: `facial clarity,`, weight: 6 },
            { prompt: `transparent clothes,`, weight: 2 },
            { prompt: `gothic style, black lace, tattoo,`, weight: 1 },
            { prompt: `poorly executed, low-quality depiction, unnatural skin texture, lack of realistic eye and face details, poorly defined dark theme, lack of depth in shadows, tattoo on face`, weight: -1 },
        ],
    },
    {
        prompts: [
            { prompt: `wildlife photography, photograph, high quality, wildlife, rabbit, f 1.8, soft focus, 8k, national geographic, award - winning photograph by nick nichols`, weight: 1 },
            { prompt: `low-quality photograph, blurry focus, low resolution, no recognition`, weight: -1 }
        ],
    },
    {
        prompts: [
            { prompt: `birds in the sky, waterfall close shot 35 mm, realism, octane render, 8k, exploration, cinematic, trending on artstation, 35 mm camera, unreal engine, hyper detailed, photo - realistic maximum detail, volumetric light, moody cinematic epic concept art, realistic matte painting, hyper photorealistic, epic, trending on artstation, movie concept art, cinematic composition, ultra - detailed, realistic`, weight: 1 },
            { prompt: `lack of realism, low-quality render, low resolution, lack of detail, unrealistic lighting, poor composition, lacking detail`, weight: -1 }
        ],
    },
    {
        prompts: [
            { prompt: `small house in the valley between the two incredibly high mountains, photo, sunset, foggy, intricate details, realistic, winter, snow, dark fantasy, lord of the rings style, elven architecture`, weight: 1 },
            { prompt: `dark fantasy, lord of the rings style, elven architecture`, weight: 3 },
            { prompt: `dark, evening`, weight: 5 },
            { prompt: `vignette`, weight: 4 },
            { prompt: `bad quality, blurry, worst quality, out of focus, tiling, poorly drawn, hdr, overexposed, too much light`, weight: -1 },
        ],
    },
    {
        prompts: [
            {
                prompt: `1girl, weapon, sword, jewelry, earrings, black_hair, breasts, solo, gloves, holding_weapon, holding_sword `, weight: 1
            },
            {
                prompt: `worst quality, low quality`, weight: -6
            }
        ],
    },
    {
        prompts: [
            { prompt: `masterpiece,`, weight: 2 },
            { prompt: `high quality,`, weight: 2 },
            { prompt: `best quality, real,`, weight: 1 },
            { prompt: `realistic,`, weight: 2 },
            { prompt: `super detailed,`, weight: 1 },
            { prompt: `full detail,`, weight: 2 },
            { prompt: `4k,`, weight: 2 },
            { prompt: `8k, interior, an open space with a white board and modern furniture`, weight: 1 },
            { prompt: `bad quality, text, sex, nsfw, worst quality, out of focus, ugly, monster`, weight: -1 },
        ],
    },
    {
        prompts: [
            { prompt: `exterior view of modern futuristic house architecture, on a hill with a view overlooking the city, bright sky, detailed luminescent oil painting, HDR, UHD, 64K`, weight: 1 },
            { prompt: `bad quality, text, blurry`, weight: -1 },
        ],
    },
    {
        prompts: [
            { prompt: `masterpiece, photorealistic, close-up photography of `, weight: 1 },
            { prompt: `grey tabby cat`, weight: 3 },
            { prompt: `typing on keyboard, wearing black rim glasses, paws on keyboard, intricating fur, sitting in front of a laptop, programming, coffee on the desk`, weight: 1 },
            { prompt: `mutation,`, weight: -1 },
            { prompt: `deformed, distorted, disfigured, bad eyes`, weight: -2 },
            { prompt: `bad anatomy, disconnected limbs, wrong body proportions, low quality, worst quality, text, watermark, signatre, logo, ugly, bad_pictures, EasyNegative`, weight: -1 },
        ],
    },
];

export default goodStableDiffusionPrompts;