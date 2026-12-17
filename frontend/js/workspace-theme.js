tailwind.config = {
    darkMode: "class",

    theme: {
        extend: {

            colors: {
                "background": "#f7f9fb",
                "primary": "#2a14b4",
                "on-tertiary": "#ffffff",
                "on-secondary": "#ffffff",
                "on-surface": "#191c1e",
                "secondary-container": "#d0e1fb",
                "on-tertiary-container": "#b7c6dc",
                "surface-bright": "#f7f9fb",
                "on-primary-container": "#c1beff",
                "outline-variant": "#c7c4d7",
                "surface-container": "#eceef0",
                "tertiary": "#2d3c4d",
                "on-secondary-fixed": "#0b1c30",
                "surface": "#f7f9fb",
                "error": "#ba1a1a",
                "surface-container-low": "#f2f4f6",
                "error-container": "#ffdad6",
                "surface-variant": "#e0e3e5",
                "tertiary-fixed": "#d4e4fa",
                "on-surface-variant": "#464554",
                "inverse-surface": "#2d3133",
                "inverse-on-surface": "#eff1f3",
                "primary-fixed-dim": "#c3c0ff",
                "on-error": "#ffffff",
                "on-secondary-container": "#54647a",
                "tertiary-fixed-dim": "#b9c8de",
                "on-tertiary-fixed-variant": "#39485a",
                "primary-container": "#4338ca",
                "on-primary-fixed-variant": "#372abf",
                "secondary": "#505f76",
                "surface-tint": "#5148d7",
                "primary-fixed": "#e3dfff",
                "on-secondary-fixed-variant": "#38485d",
                "on-error-container": "#93000a",
                "surface-container-highest": "#e0e3e5",
                "on-primary": "#ffffff",
                "inverse-primary": "#c3c0ff",
                "secondary-fixed": "#d3e4fe",
                "on-tertiary-fixed": "#0d1c2d",
                "on-primary-fixed": "#100069",
                "tertiary-container": "#445365",
                "on-background": "#191c1e",
                "outline": "#777586",
                "secondary-fixed-dim": "#b7c8e1",
                "surface-container-lowest": "#ffffff",
                "surface-dim": "#d8dadc"
            },

            borderRadius: {
                "DEFAULT": "1rem",
                "lg": "1.5rem",
                "xl": "2rem",
                "full": "9999px"
            },

            spacing: {
                "unit-sm": "0.5rem",
                "container-max": "1280px",
                "sidebar-width": "260px",
                "margin-desktop": "2.5rem",
                "unit-xs": "0.25rem",
                "unit-lg": "2rem",
                "margin-mobile": "1rem",
                "gutter": "1.5rem",
                "unit-md": "1rem"
            },

            fontFamily: {
                "headline-lg": ["Hanken Grotesk"],
                "headline-md": ["Hanken Grotesk"],
                "headline-xl": ["Hanken Grotesk"],
                "label-md": ["Hanken Grotesk"],
                "body-lg": ["Plus Jakarta Sans"],
                "body-md": ["Plus Jakarta Sans"],
                "label-sm": ["Hanken Grotesk"],
                "body-sm": ["Plus Jakarta Sans"]
            },

            fontSize: {
                "headline-lg": [
                    "32px",
                    {
                        lineHeight: "40px",
                        letterSpacing: "-0.01em",
                        fontWeight: "600"
                    }
                ],

                "headline-md": [
                    "24px",
                    {
                        lineHeight: "32px",
                        fontWeight: "600"
                    }
                ],

                "headline-xl": [
                    "40px",
                    {
                        lineHeight: "48px",
                        letterSpacing: "-0.02em",
                        fontWeight: "700"
                    }
                ],

                "label-md": [
                    "14px",
                    {
                        lineHeight: "16px",
                        letterSpacing: "0.05em",
                        fontWeight: "600"
                    }
                ],

                "body-lg": [
                    "18px",
                    {
                        lineHeight: "28px",
                        fontWeight: "400"
                    }
                ],

                "body-md": [
                    "16px",
                    {
                        lineHeight: "24px",
                        fontWeight: "400"
                    }
                ],

                "label-sm": [
                    "12px",
                    {
                        lineHeight: "14px",
                        fontWeight: "500"
                    }
                ],

                "body-sm": [
                    "14px",
                    {
                        lineHeight: "20px",
                        fontWeight: "400"
                    }
                ]
            }
        }
    }
}
