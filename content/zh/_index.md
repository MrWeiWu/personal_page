---
title: ''
date: 2022-10-24

sections:
  - block: about.biography
    id: about
    content:
      username: 毋伟

  - block: collection
    id: posts
    content:
      title: 文章
      count: 5
      filters:
        folders:
          - post
    design:
      view: compact

  - block: collection
    id: publication
    content:
      title: 论文
      count: 0
      filters:
        folders:
          - publication
    design:
      view: compact
---
