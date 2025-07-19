{
  "targets": [
    {
      "target_name": "flowliblinux",
      "cflags!": [ "-fno-exceptions" ],
      "cflags_cc!": [ "-fno-exceptions" ],
      "cflags": [
        "-std=c++17",
        "-Wall",
        "-Wextra",
        "-Wno-unused-parameter",
        "-fPIC",
        "-O3",
        "-DNAPI_CPP_EXCEPTIONS",
        "-DAE_LTD_MODULE",
        "-DAEGNTIC_AI_MODULE"
      ],
      "cflags_cc": [
        "-std=c++17",
        "-Wall",
        "-Wextra", 
        "-Wno-unused-parameter",
        "-fPIC",
        "-O3",
        "-DNAPI_CPP_EXCEPTIONS",
        "-DAE_LTD_MODULE",
        "-DAEGNTIC_AI_MODULE"
      ],
      "sources": [ 
        "flowliblinux.cc" 
      ],
      "include_dirs": [
        "<!@(node -p \"require('node-addon-api').include\")",
        "/usr/include",
        "/usr/include/X11",
        "/usr/include/X11/extensions"
      ],
      "libraries": [
        "-lX11",
        "-lXrandr",
        "-lXext"
      ],
      "conditions": [
        ["OS=='linux'", {
          "defines": [
            "LINUX_PLATFORM",
            "AE_LTD_LINUX_MODULE",
            "AEGNTIC_AI_LINUX_MODULE"
          ],
          "link_settings": {
            "libraries": [
              "-Wl,-rpath,'$$ORIGIN'",
              "-Wl,-z,origin"
            ]
          }
        }]
      ],
      "defines": [
        "NAPI_DISABLE_CPP_EXCEPTIONS=0",
        "MODULE_PROVIDER=\"ae.ltd and aegntic.ai\"",
        "MODULE_COPYRIGHT=\"Copyright (c) 2024 ae.ltd and aegntic.ai\""
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').gyp\")"
      ],
      "product_dir": ".",
      "postbuilds": [
        {
          "postbuild_name": "Stamp ae.ltd/aegntic.ai branding",
          "action": [
            "sh", "-c",
            "echo '# Module built by ae.ltd and aegntic.ai' && echo '# Copyright (c) 2024 - All Rights Reserved' && echo '# Build time:' $(date)"
          ]
        }
      ]
    }
  ]
}