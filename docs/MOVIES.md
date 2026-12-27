# Movie night

## Sources

| Source | On the TV | In step | Subtitles |
|---|---|---|---|
| YouTube, when the owner allows embedding | yes | yes, to about a second | its own, when the video has them |
| Vimeo, when the owner allows embedding | yes | yes, to about a second | its own |
| Direct link to mp4, webm, ogv, mov | yes, if the browser knows the format | yes, to a fraction of a second | srt or vtt |
| HLS stream (m3u8) | yes, if the site allows other pages | yes | in the stream |
| Internet Archive page | yes | yes | when the page has them |
| The same file on both devices | yes | yes | srt or vtt |
| Netflix, Disney+, Prime Video, Apple TV, Viu, MUBI, other pages | no, opened in the browser | no: a shared countdown only | their own |

**NetMirror is not supported.** It shows films of other services without a licence, so it is neither embedded nor opened. It was not tested for embedding.

## How it stays in step

`aurelia_movie` in the database holds one session per town: source, playing or not, position, and the server's own time of the last change. Each device measures the difference between its clock and the server's, works out where the film should be, and corrects: video files run up to 8 percent faster or slower for small differences and jump for large ones; YouTube and Vimeo jump when they are more than a second off. Changes are announced over the live channel and also asked for every seven seconds.

The picture is a normal web player laid over the screen in the room with a 3D transform. It is not a texture, because phones cannot afford that and other sites do not allow it.

## Limits

- Browsers start sound only after a tap. Whoever joins must tap once.
- Adverts on YouTube differ for each person. The game catches up afterwards.
- Phones play what their browser supports. mkv files often do not work.
- A person standing between you and the screen does not cover the film.
- iPhones cannot put the whole player into full screen; the film fills the window instead.

## Tests

`tests/moviesim.test.mjs` for the rules, `tests/movie.mjs` for two players with a real video file. YouTube is a stand-in there, because the test machine cannot reach it.
