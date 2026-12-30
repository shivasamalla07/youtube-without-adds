
"use strict";

const form = document.getElementById("videoForm");
const input = document.getElementById("youtubeURL");
const message = document.getElementById("message");
const fallback = document.getElementById("fallback");
const watchLink = document.getElementById("watchOnYoutube");
const placeholder = document.getElementById("placeholder");

let player = null;
let currentVideoURL = "";

// Extract video and playlist IDs
function extractYouTubeInfo(value) {

    let url;

    try {
        url = new URL(
            /^https?:\/\//i.test(value)
                ? value
                : "https://" + value
        );
    } catch {
        return null;
    }

    if (!["https:", "http:"].includes(url.protocol)) {
        return null;
    }

    const host = url.hostname.toLowerCase()
        .replace(/^(www\.|m\.|music\.)/, "");

    if (!["youtube.com", "youtube-nocookie.com", "youtu.be"].includes(host)) {
        return null;
    }

    const parts = url.pathname.split("/").filter(Boolean);

    let videoId = null;
    let playlistId = url.searchParams.get("list");

    if (host === "youtu.be") {
        videoId = parts[0];

    } else if (parts[0] === "watch") {
        videoId = url.searchParams.get("v");

    } else if (
        ["shorts", "live", "embed", "v"].includes(parts[0])
    ) {
        videoId = parts[1];

    } else if (parts[0] !== "playlist") {
        return null;
    }

    if (videoId && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return null;
    }

    if (playlistId && !/^[A-Za-z0-9_-]{10,}$/.test(playlistId)) {
        playlistId = null;
    }

    if (!videoId && !playlistId) {
        return null;
    }

    return {
        videoId,
        playlistId
    };
}

// Official YouTube API callback
function onYouTubeIframeAPIReady() {

    // Player is created when the user submits a valid URL.
}

// Handle YouTube playback errors
function onPlayerError(event) {

    const errors = {

        2: "Invalid YouTube video ID.",
        5: "HTML5 player playback error.",
        100: "This video is private or deleted.",
        101: "The video owner has disabled embedding.",
        150: "This video cannot be embedded.",
        153: "YouTube could not identify the player request."
    };

    message.textContent =
        errors[event.data] ||
        "Unable to play this video. It may have playback restrictions.";

    fallback.hidden = false;
    placeholder.hidden = false;
}

// Player state changes
function onPlayerStateChange(event) {

    // Video started playing
    if (event.data === YT.PlayerState.PLAYING) {

        message.textContent = "";
        fallback.hidden = true;
        placeholder.hidden = true;
    }

    // Video ended
    if (event.data === YT.PlayerState.ENDED) {
        message.textContent = "Video finished.";
    }
}

// Create or reuse YouTube player
function playVideo(info) {

    fallback.hidden = true;
    placeholder.hidden = false;
    message.textContent = "Loading video...";

    const origin = location.origin;

    if (player) {

        if (info.videoId) {
            player.loadVideoById(info.videoId);

            if (info.playlistId) {
                player.loadPlaylist({
                    list: info.playlistId,
                    listType: "playlist"
                });
            }

        } else {
            player.loadPlaylist({
                list: info.playlistId,
                listType: "playlist"
            });
        }

        return;
    }

    const options = {

        width: "100%",
        height: "100%",

        playerVars: {
            autoplay: 1,
            playsinline: 1,
            rel: 0,
            origin: origin
        },

        events: {

            onReady: function(event) {

                if (info.videoId) {
                    event.target.loadVideoById(info.videoId);

                    if (info.playlistId) {
                        event.target.loadPlaylist({
                            list: info.playlistId,
                            listType: "playlist"
                        });
                    }

                } else {
                    event.target.loadPlaylist({
                        list: info.playlistId,
                        listType: "playlist"
                    });
                }
            },

            onError: onPlayerError,
            onStateChange: onPlayerStateChange
        }
    };

    player = new YT.Player("player", options);
}

// Submit URL
form.addEventListener("submit", function(event) {

    event.preventDefault();

    const info = extractYouTubeInfo(input.value.trim());

    if (!info) {

        message.textContent = "Please enter a valid YouTube video or playlist URL.";
        fallback.hidden = true;

        return;
    }

    currentVideoURL = info.videoId
        ? "https://www.youtube.com/watch?v=" + info.videoId
        : "https://www.youtube.com/playlist?list=" + info.playlistId;

    if (info.playlistId && info.videoId) {
        currentVideoURL += "&list=" + info.playlistId;
    }

    watchLink.href = currentVideoURL;

    fallback.hidden = true;
    placeholder.hidden = false;

    // Wait until official YouTube API is available
    if (window.YT && window.YT.Player) {

        playVideo(info);

    } else {

        message.textContent = "YouTube player is still loading. Please try again.";
    }

});

// Load official YouTube API
const apiScript = document.createElement("script");

apiScript.src = "https://www.youtube.com/iframe_api";

document.head.appendChild(apiScript);
