import { CollectionReference } from 'firebase-admin/firestore';

import { Database } from './db';

type RowsRef = CollectionReference<{ value: string }>;

async function createExampleDatabaseFarewellRhymes(uid: string) {
    const nowDate = new Date();
    const record = Database.from({
        userId: uid,
        available: true,
        openToPublic: false,
        name: 'Example Database: Farewell Rhymes',
        model: 'chatgpt',
        modelParameters: {},
        quota: 20,
        createdAt: nowDate,
        updatedAt: nowDate,
        lastAccessedAt: nowDate,
    });

    await Database.save(record);

    const rows = [
        { key: 'After A While', value: 'Crocodile!' },
        { key: 'Gotta Go', value: 'Buffalo!' },
        { key: 'See You Soon', value: 'Raccoon!' },
        { key: 'Be Sweet', value: 'Parakeet!' },
        { key: 'Take Care', value: 'Polar Bear!' },
        { key: 'In A Shake', value: 'Garter Snake!' },
        { key: 'Hit The Road', value: 'Happy Toad!' },
        { key: 'Can’t Stay', value: 'Blue Jay!' },
        { key: 'Bye-Bye', value: 'Butterfly!' },
        { key: 'Give A Hug', value: 'Ladybug!' },
        { key: 'Toodle-Loo', value: 'Kangaroo!' },
        { key: 'Time To Scoot', value: 'Little Newt!' },
        { key: '‘Til Then', value: 'Penguin!' },
        { key: 'Adios', value: 'Hippos!' },
        { key: 'Hasta Manana', value: 'Iguana!' },
        { key: 'Give A Kiss', value: 'Goldfish!' },
        { key: 'Get in Line', value: 'Porcupine!' },
        { key: 'Out The Door', value: 'Dinosaur!' },
        { key: 'On The Bus', value: 'Octopus!' },
        { key: 'See You Later', value: 'Alligator!' },
    ];

    const rowsRef = record._ref!.collection('rows') as RowsRef;
    await Promise.all(rows.map((r) => rowsRef.doc(r.key).set({ value: r.value })));
}

async function createExampleDatabaseR2TransformMatrix(uid: string) {
    const nowDate = new Date();
    const record = Database.from({
        userId: uid,
        available: true,
        openToPublic: false,
        name: 'Example Database: R2TransformMatrix',
        model: 'chatgpt',
        modelParameters: {},
        quota: 20,
        createdAt: nowDate,
        updatedAt: nowDate,
        lastAccessedAt: nowDate,
    });

    await Database.save(record);

    const rows = [
        { key: 'Rotation by 90 degrees counterclockwise.', value: '0 -1; 1 0' },
        { key: 'Scaling by a factor of 2 in the x-direction.', value: '2 0; 0 1' },
        { key: 'Reflection about the y-axis.', value: '-1 0; 0 1' },
        { key: 'Shear parallel to the x-axis with a factor of 2.', value: '1 2; 0 1' },
        { key: 'Rotation by 180 degrees counterclockwise.', value: '-1 0; 0 -1' },
        { key: 'Scaling by a factor of 3 in the y-direction.', value: '1 0; 0 3' },
        { key: 'Reflection about the x-axis.', value: '1 0; 0 -1' },
        { key: 'Shear parallel to the y-axis with a factor of 1.5.', value: '1 0; 1.5 1' },
        { key: 'Rotation by 45 degrees counterclockwise.', value: '0.707 -0.707; 0.707 0.707' },
        { key: 'Scaling uniformly by a factor of 0.5.', value: '0.5 0; 0 0.5' },
        { key: 'Projection onto the y-axis.', value: '0 0; 0 1' },
        { key: 'Projection onto the x-axis.', value: '1 0; 0 0' },
        { key: 'Rotation by 270 degrees counterclockwise.', value: '0 1; -1 0' },
        { key: 'Shear parallel to the x-axis with a factor of -1.', value: '1 -1; 0 1' },
        { key: 'Shear parallel to the y-axis with a factor of -0.5.', value: '1 0; -0.5 1' },
        { key: 'Scaling by a factor of 0.25 in the x-direction.', value: '0.25 0; 0 1' },
        { key: 'Scaling by a factor of 4 in the y-direction.', value: '1 0; 0 4' },
        { key: 'Reflection about the line y=x.', value: '0 1; 1 0' },
        { key: 'Rotation by 135 degrees counterclockwise.', value: '-0.707 -0.707; 0.707 -0.707' },
        { key: 'Scaling by a factor of 5 in the x-direction.', value: '5 0; 0 1' },
    ];

    const rowsRef = record._ref!.collection('rows') as RowsRef;
    await Promise.all(rows.map((r) => rowsRef.doc(r.key).set({ value: r.value })));
}

async function createExampleDatabaseJinaAIInternship(uid: string) {
    const nowDate = new Date();
    const record = Database.from({
        userId: uid,
        available: true,
        openToPublic: false,
        name: 'Example Database: Jina AI Internship',
        model: 'chatgpt',
        modelParameters: {},
        quota: 20,
        createdAt: nowDate,
        updatedAt: nowDate,
        lastAccessedAt: nowDate,
    });

    await Database.save(record);

    const rows = [
        {
            key: 'Who can apply for the Jina AI internship program?',
            value: 'Undergraduate, Masters, and Ph.D. students from all over the world, with interest in fields such as research, engineering, marketing, and sales, are encouraged to apply. We also welcome non-technical internships in marketing, sales, executive assistance, and more. We are seeking passionate individuals ready to pioneer multimodal AI with us.',
        },
        {
            key: 'Where will the internship take place?',
            value: 'Internships must be carried out onsite at one of our offices, which are located in Berlin, Beijing, and Shenzhen.',
        },
        {
            key: 'Does Jina AI assist with visa processes?',
            value: 'Yes, Jina AI offers reasonable assistance in the visa process for successful applicants.',
        },
        {
            key: 'Does Jina AI provide any allowances or benefits for interns?',
            value: 'Yes, Jina AI provides a reasonable amount of living cost coverage for interns during the internship period.',
        },
        {
            key: "Can I work on my Master's thesis during the internship at Jina AI?",
            value: "Yes, it is possible to work on your Master's thesis during your internship at Jina AI, typically applicable to students at German universities. However, you must have prior communication and agreement from your university's supervisor. Note that we do not help students find advisors.",
        },
        {
            key: 'What does the application process involve?',
            value: 'The application process includes submitting your application form, a resume, a cover letter expressing your interest and motivation, and any relevant professional links such as GitHub or LinkedIn. We evaluate candidates based on their performance during the interview and their performance in their university.',
        },
        {
            key: 'Does Jina AI provide any letter of recommendation post-internship?',
            value: 'Yes, successful interns may receive a letter of recommendation at the end of their internship, signed by our CEO.',
        },
        {
            key: 'What is the duration of the internship?',
            value: 'The duration of the internship varies based on the role and project. However, it typically ranges from three to six months.',
        },
        {
            key: "Can I apply if I don't have prior experience in AI?",
            value: 'Yes, we welcome applications from all academic backgrounds. We value your passion and commitment to learn as much as prior experience.',
        },
        {
            key: 'Is this a paid internship?',
            value: 'Yes, our internship program offers competitive remuneration.',
        },
        {
            key: 'What opportunities will I have as a Jina AI intern?',
            value: "As a Jina AI intern, you'll get hands-on experience working on challenging projects, learn from industry experts, be part of a vibrant community, and have the opportunity to make real contributions to our pioneering work in multimodal AI.",
        },
    ];

    const rowsRef = record._ref!.collection('rows') as RowsRef;
    await Promise.all(rows.map((r) => rowsRef.doc(r.key).set({ value: r.value })));
}

export {
    createExampleDatabaseFarewellRhymes,
    createExampleDatabaseR2TransformMatrix,
    createExampleDatabaseJinaAIInternship,
};
