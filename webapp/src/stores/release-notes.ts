import axios from 'axios';

/**
 * GET BLOGS
 * @param filter=tag:getting-started on posts returns those with the tag slug that matches getting-started
 * @param page=2 will return the second set of 15 records.
 * @param limit=5 would return only 5 records.
 * @param order=published_at%20asc would return posts with the newest post last
 * params reference url: https://ghost.org/docs/content-api/
 * @returns blogs list
 */
export const getBlogs = ({page, limit, order, include = 'authors,tags'}) => {
  return axios({
    method: "GET",
    url: "https://jina-ai-gmbh.ghost.io/ghost/api/content/posts/",
    params: {
      key: "2652cf20335454671600707967",
      filter: "title:~'promptperfect'",
      page,
      limit,
      order,
      include,
    },
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
    },
    responseType: "json",
  }).then(res => {
    return Promise.resolve(res.data)
  }).catch(err => {
    return Promise.resolve({posts: [], meta: undefined})
  })
}
