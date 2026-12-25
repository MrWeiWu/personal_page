---
title: ''
date: 2022-10-24

# The theme supports two homepage block types:
#   about.biography: renders the author profile named by content.username
#   collection: renders pages from content.filters.folders, limited by content.count
sections:
  - block: about.biography
    id: about
    content:
      username: Wei Wu

  - block: collection
    id: posts
    content:
      title: Writing
      count: 5
      filters:
        folders:
          - post
    design:
      view: compact

  - block: collection
    id: publication
    content:
      title: Publications
      count: 0
      filters:
        folders:
          - publication
    design:
      view: compact
---
