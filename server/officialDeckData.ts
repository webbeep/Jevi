/**
 * Precomputed official-steps cards. scripts/buildOfficialDeck.ts rewrites the array.
 * A card is stored only when every step was read on the help page it cites.
 */

export interface DeckGroup {
  label?: string;
  steps: string[];
}

export interface DeckSource {
  url: string;
  title: string;
  label: string;
  groups: DeckGroup[];
}

export interface DeckCard {
  product: string;
  procedure: string;
  name: string;
  title: string;
  read: string;
  sources: DeckSource[];
}

export const OFFICIAL_DECK: DeckCard[] = [
  {
    "product": "airtable",
    "procedure": "cancel",
    "name": "Airtable",
    "title": "Cancel Airtable",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.airtable.com/articles/2675548758-creating-canceling-and-deleting-your-airtable-account",
        "title": "Creating, canceling, and deleting your Airtable account | Airtable Help Center",
        "label": "Airtable help",
        "groups": [
          {
            "steps": [
              "Open your Airtable account page.",
              "Under \"Workspace settings,\" select the workspace you want to downgrade.",
              "Click \"Change or cancel plan\".",
              "Review the listed changes on the confirmation screen, then click \"Continue cancellation\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "airtable",
    "procedure": "downgrade",
    "name": "Airtable",
    "title": "Downgrade Airtable",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.airtable.com/articles/3051898591-upgrading-and-downgrading-your-airtable-workspace-plan",
        "title": "Upgrading and downgrading your Airtable workspace plan | Airtable Help Center",
        "label": "Airtable help",
        "groups": [
          {
            "steps": [
              "Open your \"Airtable account overview\".",
              "Select the workspace with the plan you want to verify from the Workspace settings menu. Your workspace settings page opens detailing your plan type under the under the Workspace plan” section."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "android",
    "procedure": "cache",
    "name": "Android",
    "title": "Clear the cache on Android",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/accounts/answer/32050?hl=en&co=GENIE.Platform%3DAndroid",
        "title": "Clear cache & cookies - Android phone & tablet - Google Account Help",
        "label": "Android help",
        "groups": [
          {
            "steps": [
              "On your Android device, open Chrome.",
              "On the right of the address bar, tap More \"Delete browsing data\". To delete \"browsing history\" (including open tabs), choose a duration and tap \"Delete data\". The default duration is 15 minutes.",
              "To choose more specific types of data you want to delete, tap \"More options\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "android",
    "procedure": "dark-mode",
    "name": "Android",
    "title": "Dark mode on Android",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/android/answer/9730472?hl=en",
        "title": "Change to dark theme or adjust the color scheme on your Android device - Android Help",
        "label": "Android help",
        "groups": [
          {
            "steps": [
              "Open your device’s Settings app.",
              "Tap \"Display & touch\" \"Dark theme\" \"Expanded\".",
              "To turn dark theme on or off: Tap the Quick Settings dark theme tile."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "android",
    "procedure": "do-not-disturb",
    "name": "Android",
    "title": "Do Not Disturb on Android",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/android/answer/9069335?hl=en",
        "title": "Limit interruptions with Modes & Do Not Disturb on Android - Android Help",
        "label": "Android help",
        "groups": [
          {
            "steps": [
              "Open your device's Settings app.",
              "Tap \"Modes\" Do Not Disturb \"Turn on now\".",
              "Open your device’s Settings app.",
              "Tap \"Modes\" \"Bedtime\" \"Set up Bedtime\". To edit the default schedule, under “When to turn on automatically,” turn on \"Bedtime routine\" to set a start time and end time.",
              "Under “Set up a Bedtime mode,” you can: Set a custom schedule.",
              "Tap \"Use a schedule\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "android",
    "procedure": "notifications-off",
    "name": "Android",
    "title": "Turn off notifications on Android",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/android/answer/9079661?hl=en",
        "title": "Control notifications on Android - Android Help",
        "label": "Android help",
        "groups": [
          {
            "steps": [
              "Under \"Most recent,\" find apps that recently sent you notifications. To find more apps, in the dropdown menu, tap \"All apps\".",
              "Tap the app.",
              "Turn the app's notifications on or off. You can turn off all notifications for a listed app or choose from specific categories.",
              "To find your notifications, from the top of your screen, swipe down.",
              "Touch and hold the notification, and then tap Settings.",
              "Choose your settings: To turn off all notifications, turn off \"All notifications\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "bitbucket",
    "procedure": "cancel",
    "name": "Bitbucket",
    "title": "Cancel Bitbucket",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.atlassian.com/subscriptions-and-billing/docs/cancel-a-subscription/",
        "title": "Deactivate a subscription | Atlassian Support",
        "label": "Bitbucket help",
        "groups": [
          {
            "steps": [
              "Go to \"my.atlassian.com\".",
              "Find the subscription you want to cancel, then select to expand options.",
              "Select the \"Cancel Subscription\" and follow the prompts to confirm."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "bitbucket",
    "procedure": "downgrade",
    "name": "Bitbucket",
    "title": "Downgrade Bitbucket",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://confluence.atlassian.com/bitbucketserver104/downgrade-bitbucket-when-upgrading-with-server-license-to-bitbucket-data-center-8-15-and-later-1822592208.html",
        "title": "Downgrade Bitbucket when upgrading with Server license to Bitbucket Data Center 8.15 and later | Bitbucket Data Center 10.4 | Atlassian Documentation",
        "label": "Bitbucket help",
        "groups": [
          {
            "steps": [
              "Go to the installation directory of your previous Bitbucket version.",
              "Go to \"Administration\" > \"Licensing\".",
              "Select \"Edit license\" and enter your Data Center license key.",
              "Select \"Save\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "box",
    "procedure": "cancel",
    "name": "Box",
    "title": "Cancel Box",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.box.com/hc/en-us/articles/360043694874-How-To-Cancel-Your-Box-Account-Subscription",
        "title": "How To Cancel Your Box Account / Subscription – Box Support",
        "label": "Box help",
        "groups": [
          {
            "steps": [
              "Click your account avatar in the upper right, and then select \"Account Settings\".",
              "In the Account Details section, click \"Cancel Account\".",
              "Complete the survey and click \"Continue\".",
              "Click \"Permanently Cancel My Account\" to confirm and complete the process."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "calendly",
    "procedure": "cancel",
    "name": "Calendly",
    "title": "Cancel Calendly",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://calendly.com/help/how-to-cancel-your-calendly-subscription",
        "title": "How to cancel your Calendly subscription | Calendly Help",
        "label": "Calendly help",
        "groups": [
          {
            "steps": [
              "Go to the \"Billing page\" in the \"Admin Center\".",
              "Select \"Change plan\".",
              "Choose \"Upgrade/Downgrade\".",
              "From the available options, select the \"Free plan\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "calendly",
    "procedure": "downgrade",
    "name": "Calendly",
    "title": "Downgrade Calendly",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://calendly.com/help/how-to-cancel-your-calendly-subscription",
        "title": "How to cancel your Calendly subscription | Calendly Help",
        "label": "Calendly help",
        "groups": [
          {
            "steps": [
              "Go to the \"Billing page\" in the \"Admin Center\".",
              "Select \"Change plan\".",
              "Choose \"Upgrade/Downgrade\".",
              "From the available options, select the \"Free plan\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "chrome",
    "procedure": "cache",
    "name": "Chrome",
    "title": "Clear the cache on Chrome",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/accounts/answer/32050?hl=en&co=GENIE.Platform%3DDesktop",
        "title": "Clear cache & cookies - Computer - Google Account Help",
        "label": "Chrome help",
        "groups": [
          {
            "label": "Computer",
            "steps": [
              "On your computer, open Chrome.",
              "At the top right, select More \"Delete browsing data\".",
              "Choose a time range, like \"Last hour\" or \"All time\".",
              "Select Cookies and other site data.",
              "To confirm, select \"Delete data\"."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/accounts/answer/32050?hl=en&co=GENIE.Platform%3DAndroid",
        "title": "Clear cache & cookies - Android phone & tablet - Google Account Help",
        "label": "Android",
        "groups": [
          {
            "label": "Android",
            "steps": [
              "On your Android device, open Chrome.",
              "On the right of the address bar, tap More \"Delete browsing data\". To delete \"browsing history\" (including open tabs), choose a duration and tap \"Delete data\". The default duration is 15 minutes.",
              "To choose more specific types of data you want to delete, tap \"More options\"."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/accounts/answer/32050?hl=en&co=GENIE.Platform%3DiOS",
        "title": "Clear cache & cookies - iPhone & iPad - Google Account Help",
        "label": "iPhone",
        "groups": [
          {
            "label": "iPhone",
            "steps": [
              "On your iPhone or iPad, open Chrome.",
              "Tap More \"Delete Browsing Data\".",
              "To select specific data you want to delete: Tap \"Browsing Data\".",
              "Select the types of browsing data you want to delete. To delete saved passwords, tap \"Manage other Google data\" \"Passwords and passkeys\".",
              "Tap \"Confirm\".",
              "Tap \"Delete Browsing Data\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "chrome",
    "procedure": "default-browser",
    "name": "Chrome",
    "title": "Make Chrome the default browser",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/chrome/answer/95417?hl=en&co=GENIE.Platform%3DDesktop",
        "title": "Make Chrome your default browser - Computer - Google Chrome Help",
        "label": "Chrome help",
        "groups": [
          {
            "label": "Windows 11",
            "steps": [
              "On your computer, select Start.",
              "Select Settings \"Apps\" \"Default apps\".",
              "Under \"Set defaults for applications,\" in the search box, enter Chrome.",
              "Select \"Google Chrome\"."
            ]
          },
          {
            "label": "Windows 10",
            "steps": [
              "On your computer, select Start.",
              "Select Settings.",
              "Open your default apps: \"Original version:\" Select \"System\" \"Default apps\".",
              "Creators Update: Select Apps Default apps.",
              "At the bottom, under \"Web browser,\" select your current browser.",
              "In the \"Choose an app\" window, select \"Google Chrome\"."
            ]
          },
          {
            "label": "Mac",
            "steps": [
              "On your computer, open Chrome.",
              "At the top right, select More \"Settings\".",
              "In the \"Default browser\" section, select \"Make default\". If you don't find the button, Chrome is already your default browser."
            ]
          },
          {
            "label": "Linux",
            "steps": [
              "On your computer, open Chrome.",
              "At the top right, select More \"Settings\".",
              "In the \"Default browser\" section, select \"Make default\". If you don't find the button, Chrome is already your default browser."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/chrome/answer/95417?hl=en&co=GENIE.Platform%3DAndroid",
        "title": "Make Chrome your default browser - Android phone & tablet - Google Chrome Help",
        "label": "Android",
        "groups": [
          {
            "label": "Android",
            "steps": [
              "Open Chrome.",
              "Tap More \"Make Chrome default\".",
              "Select the button next to “Chrome.",
              "Learn how to open Chrome quickly on your phone or tablet."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/chrome/answer/95417?hl=en&co=GENIE.Platform%3DiOS",
        "title": "Make Chrome your default browser - iPhone & iPad - Google Chrome Help",
        "label": "iPhone",
        "groups": [
          {
            "label": "iPhone",
            "steps": [
              "On your iPhone or iPad, open Chrome.",
              "Tap More Settings \"Default Browser\".",
              "Tap \"Go to\" \"Settings...\" \"Default Browser App\".",
              "If you don't find the option to change your default browser, \"update to the latest version of Chrome\".",
              "Learn how to open Chrome quickly on your phone or tablet."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "chrome",
    "procedure": "search-engine",
    "name": "Chrome",
    "title": "Change the search engine in Chrome",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/chrome/answer/95426?hl=en&co=GENIE.Platform%3DDesktop",
        "title": "Set default search engine and site search shortcuts - Computer - Google Chrome Help",
        "label": "Chrome help",
        "groups": [
          {
            "label": "Computer",
            "steps": [
              "On your computer, open Chrome.",
              "At the top right, select More \"Settings\".",
              "Select \"Search engine\".",
              "Under \"Search engine,\" select \"Change\".",
              "Select a new default search engine."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/chrome/answer/95426?hl=en&co=GENIE.Platform%3DAndroid",
        "title": "Set default search engine and site search shortcuts - Android phone & tablet - Google Chrome Help",
        "label": "Android",
        "groups": [
          {
            "label": "Android",
            "steps": [
              "On your Android device, open Chrome.",
              "At the top right, tap More \"Settings\".",
              "Under \"Basics,\" tap \"Search engine\".",
              "Select the search engine you want to use. Your recently visited search engines are added as options."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/chrome/answer/95426?hl=en&co=GENIE.Platform%3DiOS",
        "title": "Set default search engine and site search shortcuts - iPhone & iPad - Google Chrome Help",
        "label": "iPhone",
        "groups": [
          {
            "label": "iPhone",
            "steps": [
              "On your iPhone or iPad, open Chrome.",
              "Tap More Settings \"Search engine\".",
              "Select the search engine you want to use. Your recently visited search engines are added as options."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "close",
    "procedure": "cancel",
    "name": "Close",
    "title": "Cancel Close",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.close.com/account-management/plans-and-billing/adding-and-removing-users",
        "title": "Managing users and cancellation | Close Help Center",
        "label": "Close help",
        "groups": [
          {
            "steps": [
              "During the removal process, you can select which other user you’d like to reassign the removed user’s open tasks, opportunities, and phone numbers to using the reassign menus.",
              "Only \"open\" opportunities are included in this reassignment step. Won and Lost (closed) opportunities are not included in the removal modal and won’t be reassigned from here.",
              "If you don’t select a replacement owner in the removal modal, no reassignment will be performed as part of the removal flow (the opportunity owner field is not changed)."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "close",
    "procedure": "downgrade",
    "name": "Close",
    "title": "Downgrade Close",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.close.com/account-management/plans-and-billing/adding-and-removing-users",
        "title": "Managing users and cancellation | Close Help Center",
        "label": "Close help",
        "groups": [
          {
            "steps": [
              "During the removal process, you can select which other user you’d like to reassign the removed user’s open tasks, opportunities, and phone numbers to using the reassign menus.",
              "Only \"open\" opportunities are included in this reassignment step. Won and Lost (closed) opportunities are not included in the removal modal and won’t be reassigned from here.",
              "If you don’t select a replacement owner in the removal modal, no reassignment will be performed as part of the removal flow (the opportunity owner field is not changed)."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "cloudflare",
    "procedure": "cancel",
    "name": "Cloudflare",
    "title": "Cancel Cloudflare",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://developers.cloudflare.com/billing/manage/cancel-subscription/",
        "title": "Cancel Cloudflare subscriptions · Cloudflare Billing docs",
        "label": "Cloudflare help",
        "groups": [
          {
            "steps": [
              "In the Cloudflare dashboard, go to the Billing page. Go to Billing ↗",
              "Select \"Subscriptions\".",
              "Find the subscription you want to cancel and select \"Cancel\".",
              "Select a reason for cancellation.",
              "Select \"Confirm\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "cloudflare",
    "procedure": "downgrade",
    "name": "Cloudflare",
    "title": "Downgrade Cloudflare",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://developers.cloudflare.com/billing/manage/cancel-subscription/",
        "title": "Cancel Cloudflare subscriptions · Cloudflare Billing docs",
        "label": "Cloudflare help",
        "groups": [
          {
            "steps": [
              "In the Cloudflare dashboard, go to the Billing page. Go to Billing ↗",
              "Select \"Subscriptions\".",
              "Select the feature you want to turn off under \"Active Subscriptions\" (Free or Pro customers) or \"Plan Extensions\" (Enterprise customers).",
              "Follow the product-specific instructions to turn off the feature. The flow may ask you to turn off a switch, select a button, or choose Disable from a drop-down list."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "confluence",
    "procedure": "cancel",
    "name": "Confluence",
    "title": "Cancel Confluence",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.atlassian.com/subscriptions-and-billing/docs/cancel-a-subscription/",
        "title": "Deactivate a subscription | Atlassian Support",
        "label": "Confluence help",
        "groups": [
          {
            "steps": [
              "Go to \"my.atlassian.com\".",
              "Find the subscription you want to cancel, then select to expand options.",
              "Select the \"Cancel Subscription\" and follow the prompts to confirm."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "confluence",
    "procedure": "downgrade",
    "name": "Confluence",
    "title": "Downgrade Confluence",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.atlassian.com/confluence-cloud/docs/removing-users-and-downgrading-to-confluence-free/",
        "title": "Removing users and downgrading to Confluence Free | Confluence Cloud | Atlassian Support",
        "label": "Confluence help",
        "groups": [
          {
            "steps": [
              "Go to \"admin.atlassian.com\" and select the \"billing\" tab.",
              "Under Products and Apps, look for Confluence and select Manage.",
              "Under \"Active Subscriptions\", find your Confluence Premium subscription.",
              "Select \"Change\" and pick \"Free\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "copper",
    "procedure": "downgrade",
    "name": "Copper",
    "title": "Downgrade Copper",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.copper.com/en/articles/8823466-change-subscription-tier",
        "title": "Copper help",
        "label": "Copper help",
        "groups": [
          {
            "steps": [
              "To upgrade your subscription, go to Settings > Billing in the Copper web app. There, you will see options to change your plan type and number of seats.",
              "If you don't see the option you're looking for, feel free to use the in-app chat icon to get in touch with our team."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "dropbox",
    "procedure": "cancel",
    "name": "Dropbox",
    "title": "Cancel Dropbox",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.dropbox.com/plans/downgrade-dropbox-individual-plans",
        "title": "Cancel or change a Dropbox subscription - Dropbox Help",
        "label": "Dropbox help",
        "groups": [
          {
            "steps": [
              "Log in to dropbox.com.",
              "Click the round account menu. Depending on your account, this may appear as your profile photo, your initials, or a person icon.",
              "Click \"Manage account\".",
              "Click \"Cancel plan\" at the bottom of the page.",
              "Select a reason for canceling.",
              "Click \"Continue canceling\" or \"Confirm change\" and follow the prompts."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "dropbox",
    "procedure": "downgrade",
    "name": "Dropbox",
    "title": "Downgrade Dropbox",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.dropbox.com/plans/downgrade-team-plan?fallback=true",
        "title": "How to downgrade your team’s subscription - Dropbox Help",
        "label": "Dropbox help",
        "groups": [
          {
            "steps": [
              "Log in to dropbox.com with your admin credentials.",
              "Click \"Admin console\" in the left sidebar.",
              "Click \"Billing\".",
              "Under \"Products\", click \"Manage licenses\".",
              "Enter the new total number of licenses you want your team to have.",
              "Click \"Remove licenses\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "figma",
    "procedure": "cancel",
    "name": "Figma",
    "title": "Cancel Figma",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.figma.com/hc/en-us/articles/29316602010775-Cancel-or-renew-a-Community-plugin-subscription",
        "title": "Cancel or renew a Community plugin subscription – Figma Learn - Help Center",
        "label": "Figma help",
        "groups": [
          {
            "steps": [
              "Review your purchase history",
              "From the \"file browser\", select your avatar in the top-right corner to open the account menu.",
              "Click \"Settings\".",
              "Select the \"Community\" tab.",
              "Under Community purchases, locate the subscription you want to manage.",
              "From the dropdown, select \"Manage subscription\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "figma",
    "procedure": "downgrade",
    "name": "Figma",
    "title": "Downgrade Figma",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.figma.com/hc/en-us/articles/360046216313-Upgrade-or-downgrade-your-plan",
        "title": "Upgrade or downgrade your plan – Figma Learn - Help Center",
        "label": "Figma help",
        "groups": [
          {
            "steps": [
              "Click \"Admin\".",
              "Select the \"Settings\" tab.",
              "In the \"Plan\" section, click \"Cancel plan\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "freshsales",
    "procedure": "cancel",
    "name": "Freshsales",
    "title": "Cancel Freshsales",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://crmsupport.freshworks.com/support/solutions/articles/50000001619-how-to-cancel-your-subscription",
        "title": "How to Cancel your Subscription : Freshsales",
        "label": "Freshsales help",
        "groups": [
          {
            "steps": [
              "1) Login to freshmarketer and click on settings -> Plans and Billing",
              "2) In the next page select Manage Subscription",
              "Technical Support Don't see what you're looking for? Just drop us a mail",
              "Did you find it helpful? Yes No"
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "freshsales",
    "procedure": "downgrade",
    "name": "Freshsales",
    "title": "Downgrade Freshsales",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://crmsupport.freshworks.com/support/solutions/articles/50000002463-how-to-upgrade-or-downgrade-my-plan",
        "title": "How to upgrade or downgrade my plan : Freshsales",
        "label": "Freshsales help",
        "groups": [
          {
            "steps": [
              "Go to Admin Settings > Account Settings > Plans and Billing.",
              "In the Manage plan page appears, click on Change plan.",
              "Click Buy Plan under the plan of your choice.",
              "Click Update Subscription. If you are downgrading, you will receive a pop-up message that shows the features and add-ons that you will lose on downgrade. Click Confirm Plan Switch."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "front",
    "procedure": "cancel",
    "name": "Front",
    "title": "Cancel Front",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.front.com/en/articles/2190",
        "title": "How to cancel your subscription",
        "label": "Front help",
        "groups": [
          {
            "steps": [
              "Click the gear icon and navigate to your company settings. Select Billing in the sidebar, then select Upcoming plan at renewal.",
              "See this FAQ if you can't access the Billing tab.",
              "Click Cancel plan.",
              "You will see a confirmation page with a summary of your account that you will be canceling. Review the items, check the box to acknowledge, and click Confirm.",
              "Select a reason for canceling, then click Cancel Plan."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "front",
    "procedure": "downgrade",
    "name": "Front",
    "title": "Downgrade Front",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.front.com/en/articles/2191",
        "title": "Manage your billing and invoices",
        "label": "Front help",
        "groups": [
          {
            "steps": [
              "Click the gear icon, navigate to the company settings tab, then select Billing. You can also use the search bar in settings to navigate to the Billing tab.",
              "By default, you'll see your current subscription information in the Current plan tab. This includes active and inactive add-ons.",
              "If you would like to review or update your renewal plan, select the Upcoming plan at renewal tab. Information regarding your subscription at time of renewal can be found here."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "gitlab",
    "procedure": "cancel",
    "name": "GitLab",
    "title": "Cancel GitLab",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://docs.gitlab.com/subscriptions/manage_subscription/",
        "title": "Manage subscription | GitLab Docs",
        "label": "GitLab help",
        "groups": [
          {
            "steps": [
              "Sign in to the \"Customers Portal\".",
              "Go to the \"Subscriptions & purchases\" page.",
              "By the relevant subscription, select \"Subscription actions\" ( ellipsis_v) > \"Cancel subscription\".",
              "Select \"Cancel subscription\".",
              "By the relevant subscription, select \"Subscription actions\" ( ellipsis_v) > \"Turn on auto-renew\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "grammarly",
    "procedure": "cancel",
    "name": "Grammarly",
    "title": "Cancel Grammarly",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.grammarly.com/hc/en-us/articles/115000090172-How-to-cancel-your-subscription",
        "title": "How to cancel your subscription – Grammarly Support",
        "label": "Grammarly help",
        "groups": [
          {
            "steps": [
              "Sign in to your account and click the Account tab in the left sidebar.",
              "Click \"Your account\" → \"Subscription\" in the menu that appears next.",
              "Click \"Cancel Subscription\" at the bottom of the page.",
              "In the window that appears, click \"Continue\".",
              "Choose a reason for cancellation, then click \"Cancel Subscription\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "grammarly",
    "procedure": "downgrade",
    "name": "Grammarly",
    "title": "Downgrade Grammarly",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.grammarly.com/hc/en-us/articles/360054000152-Change-your-subscription-settings",
        "title": "Change your subscription settings – Grammarly Support",
        "label": "Grammarly help",
        "groups": [
          {
            "steps": [
              "Go to the \"Subscription\" page.",
              "In the \"Plan\" section, click \"Update plan\".",
              "In the window that opens, choose your preferred subscription and click \"Continue\".",
              "On the next page, click \"Update plan\" to save the changes."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "helpscout",
    "procedure": "cancel",
    "name": "Help Scout",
    "title": "Cancel Help Scout",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://docs.helpscout.com/article/473-cancel-your-help-scout-account",
        "title": "Cancel Your Help Scout Account - Help Scout Support",
        "label": "Help Scout help",
        "groups": [
          {
            "steps": [
              "Click your avatar or initials in the right corner of the right corner of the top navigation menu, then select \"Your Plan\".",
              "We're sorry to see you go! Only the Account Owner can cancel the account, and if you're sure you want to cancel, please remember that there's no turning back — the account will be terminated immediately.",
              "As soon as you click \"Permanently Delete My Account\", your account will be inaccessible.",
              "If you do not see the Delete account link on this page, scroll back to the top and look for the link to \"Manage your plan\", then on that page scroll down to find \"Delete account\".",
              "🚨 Your account is not canceled until you click \"Permanently Delete My Account\" on this screen."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "helpscout",
    "procedure": "downgrade",
    "name": "Help Scout",
    "title": "Downgrade Help Scout",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://docs.helpscout.com/article/473-cancel-your-help-scout-account",
        "title": "Cancel Your Help Scout Account - Help Scout Support",
        "label": "Help Scout help",
        "groups": [
          {
            "steps": [
              "Click your avatar or initials in the right corner of the right corner of the top navigation menu, then select \"Your Plan\".",
              "We're sorry to see you go! Only the Account Owner can cancel the account, and if you're sure you want to cancel, please remember that there's no turning back — the account will be terminated immediately.",
              "As soon as you click \"Permanently Delete My Account\", your account will be inaccessible.",
              "If you do not see the Delete account link on this page, scroll back to the top and look for the link to \"Manage your plan\", then on that page scroll down to find \"Delete account\".",
              "🚨 Your account is not canceled until you click \"Permanently Delete My Account\" on this screen."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "hubspot",
    "procedure": "cancel",
    "name": "HubSpot",
    "title": "Cancel HubSpot",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://knowledge.hubspot.com/account/how-do-i-cancel-my-hubspot-account",
        "title": "Downgrade or cancel your HubSpot subscription",
        "label": "HubSpot help",
        "groups": [
          {
            "steps": [
              "In your HubSpot account, click your \"account name\" in the top right corner, then click \"Account & Billing\".",
              "Click the \"Subscriptions\" tab.",
              "In the Auto-Renewal Terms section, click \"Cancel auto-renewal\".",
              "Select which \"products\" you want to cancel. To cancel all subscriptions, select all products. Make sure to review the \"list of features that'll be affected\" when you cancel a subscription.",
              "Click \"Next\".",
              "Select a \"cancellation reason\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "hubspot",
    "procedure": "downgrade",
    "name": "HubSpot",
    "title": "Downgrade HubSpot",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://knowledge.hubspot.com/account/how-do-i-cancel-my-hubspot-account",
        "title": "Downgrade or cancel your HubSpot subscription",
        "label": "HubSpot help",
        "groups": [
          {
            "steps": [
              "In your HubSpot account, click your \"account name\" in the top right corner, then click \"Account & Billing\".",
              "Click the \"Subscriptions\" tab.",
              "In the Auto-Renewal Terms section, click \"Cancel auto-renewal\".",
              "Select which \"products\" you want to cancel. To cancel all subscriptions, select all products. Make sure to review the \"list of features that'll be affected\" when you cancel a subscription.",
              "Click \"Next\".",
              "Select a \"cancellation reason\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "intercom",
    "procedure": "cancel",
    "name": "Intercom",
    "title": "Cancel Intercom",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://www.intercom.com/help/en/articles/9088378-how-to-cancel-your-subscription",
        "title": "Intercom",
        "label": "Intercom help",
        "groups": [
          {
            "steps": [
              "Log in to your Intercom workspace.",
              "Navigate to \"Settings > Subscription > Billing\".",
              "Select \"Payment details\" at the top.",
              "Scroll down and click on Cancel subscription."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "intercom",
    "procedure": "downgrade",
    "name": "Intercom",
    "title": "Downgrade Intercom",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://www.intercom.com/help/en/articles/8344189-how-to-manage-your-subscription",
        "title": "Intercom",
        "label": "Intercom help",
        "groups": [
          {
            "steps": [
              "Navigate to \"Settings > Workspace > Teammates\".",
              "Hover over the teammate’s name and click \"Edit\".",
              "Select \"Remove Teammate\". You may be prompted to reassign their conversations or leave them unassigned. Any unassigned messages will move to the Unassigned inbox, and conversation history will remain accessible."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "iphone",
    "procedure": "dark-mode",
    "name": "iPhone",
    "title": "Dark mode on iPhone",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.apple.com/en-us/108350",
        "title": "iPhone help",
        "label": "iPhone help",
        "groups": [
          {
            "steps": [
              "In the Settings app, tap Appearance.",
              "Select Dark to turn on Dark Mode."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "iphone",
    "procedure": "do-not-disturb",
    "name": "iPhone",
    "title": "Do Not Disturb on iPhone",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.apple.com/en-us/105112",
        "title": "iPhone help",
        "label": "iPhone help",
        "groups": [
          {
            "steps": [
              "Open Control Center: On iPhone X and later, and iPad, swipe down from the top-right corner of your screen.",
              "On iPhone SE, and iPhone 8 and earlier, swipe up from the bottom edge of your screen.",
              "Directly tap the Do Not Disturb icon on the Focus button."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "klaviyo",
    "procedure": "cancel",
    "name": "Klaviyo",
    "title": "Cancel Klaviyo",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.klaviyo.com/hc/en-us/articles/1260805595309",
        "title": "How to downgrade to free, cancel a plan, or close your Klaviyo account | Klaviyo Help Center",
        "label": "Klaviyo help",
        "groups": [
          {
            "steps": [
              "Open the account menu and select \"Billing\".",
              "On the \"Overview\" tab, click \"Cancel plan\".",
              "Select the plan(s) you want to cancel. If you want to cancel your account, select \"Cancel all plans\".",
              "Click \"Continue\".",
              "Select a reason, choose an option in the \"Reason\" dropdown, then click \"Continue\".",
              "Select when you want your plan to end: \"At the end of my billing cycle\" (recommended). Campaigns and flows will continue to send until the date listed as the last day of this billing cycle."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "klaviyo",
    "procedure": "downgrade",
    "name": "Klaviyo",
    "title": "Downgrade Klaviyo",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.klaviyo.com/hc/en-us/articles/1260805595309",
        "title": "How to downgrade to free, cancel a plan, or close your Klaviyo account | Klaviyo Help Center",
        "label": "Klaviyo help",
        "groups": [
          {
            "steps": [
              "Navigate back to \"Billing\".",
              "Go to the \"Preferences\" tab.",
              "Scroll down to the Reactivate your account section.",
              "Click \"Reactivate to free\".",
              "In the confirmation window, click \"Activate free plan\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "mailchimp",
    "procedure": "cancel",
    "name": "Mailchimp",
    "title": "Cancel Mailchimp",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://mailchimp.com/help/close-an-account/",
        "title": "Pause or Cancel Your Account | Mailchimp",
        "label": "Mailchimp help",
        "groups": [
          {
            "steps": [
              "Click your profile icon and choose \"Account & billing\" or \"Account\", depending on your user type.",
              "Click the \"Settings\" drop-down, and choose \"Manage my plan\".",
              "Click \"Delete my account\".",
              "click \"Continue to delete\".",
              "Confirm your password and enter DELETE in the confirmation fields.",
              "Click \"Permanently delete\" to delete your Mailchimp account."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "mailchimp",
    "procedure": "downgrade",
    "name": "Mailchimp",
    "title": "Downgrade Mailchimp",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://mailchimp.com/help/change-or-pause-your-pricing-plan/",
        "title": "Change or Pause Your Marketing Plan | Mailchimp",
        "label": "Mailchimp help",
        "groups": [
          {
            "steps": [
              "Click your profile icon and choose \"Account\".",
              "Click the \"Billing\" drop-down and choose \"Monthly plans or credits\".",
              "In the \"Marketing Plan\" section, click \"Change Plan\".",
              "Choose your plan and select your contact limit from the \"contact amount\" drop-down.",
              "Click \"Downgrade\".",
              "Review your downgrade."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "meet",
    "procedure": "cancel",
    "name": "Google Meet",
    "title": "Cancel Google Meet",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/google-workspace-individual/answer/10758208?hl=en",
        "title": "Cancel your Google Workspace Individual subscription - Google Workspace Individual Help",
        "label": "Google Meet help",
        "groups": [
          {
            "steps": [
              "On your computer, go to \"manage your account\".",
              "Under \"Upcoming Payment,\" click \"Cancel subscription\".",
              "Click \"Finalize cancellation\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "microsoft365",
    "procedure": "cancel",
    "name": "Microsoft 365",
    "title": "Cancel Microsoft 365",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.microsoft.com/en-us/accounts-billing/subscriptions/cancel-a-microsoft-365-subscription",
        "title": "Cancel a Microsoft 365 subscription | Microsoft Support",
        "label": "Microsoft 365 help",
        "groups": [
          {
            "steps": [
              "Go to account.microsoft.com/services/microsoft365 and if prompted, sign in with the same Microsoft account used to purchase your Microsoft 365 subscription. Sign in",
              "Select \"Cancel subscription\" (it might say \"Upgrade or Cancel\").",
              "See the \"Please review\" section at the top of the cancel page.",
              "Review the additional information on the page, and at the bottom select \"I want to keep my benefits\" if you decide to keep your subscription, or \"I don't want my subscription\", if you choose to go ahead and cancel.",
              "Read the \"What happens if you exceed your quota?\" section in \"How Microsoft storage works\" for more information."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "microsoft365",
    "procedure": "downgrade",
    "name": "Microsoft 365",
    "title": "Downgrade Microsoft 365",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://learn.microsoft.com/en-us/answers/questions/5815972/downgrade-my-subscription",
        "title": "downgrade my subscription - Microsoft Q&A",
        "label": "Microsoft 365 help",
        "groups": [
          {
            "steps": [
              "Under \"Services & subscriptions\", locate \"Microsoft 365 Family\".",
              "Select \"Manage\".",
              "Either: Select \"Cancel subscription\" (or \"Upgrade or Cancel\") and follow the prompts, or",
              "Select \"Turn off recurring billing\" so it will expire at the end of the current term."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "netflix",
    "procedure": "cancel",
    "name": "Netflix",
    "title": "Cancel Netflix",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.netflix.com/en/node/407",
        "title": "How to cancel Netflix | Netflix Help Center",
        "label": "Netflix help",
        "groups": [
          {
            "steps": [
              "Go to the \"Manage your membership\" page. You may need to sign in first if you haven't already.",
              "Tap or click Cancel.",
              "Under Cancel, tap or click Finish Cancellation."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "netflix",
    "procedure": "downgrade",
    "name": "Netflix",
    "title": "Downgrade Netflix",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.netflix.com/en/node/22",
        "title": "How to change your plan | Netflix Help Center",
        "label": "Netflix help",
        "groups": [
          {
            "steps": [
              "Go to the \"Change Plan\" page in a browser. You may need to sign in if you haven't already.",
              "Choose the plan you'd like, then select Continue or Update. If you don't have the option to change your plan, see \"Can't change plan\" below.",
              "Tap or click Confirm Change or Confirm.",
              "A Kids profile is active when you go to the Change Plan page. See \"How to switch profiles\" to change to a different one."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "netflix",
    "procedure": "pause",
    "name": "Netflix",
    "title": "Pause Netflix",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.netflix.com/en/node/407",
        "title": "How to cancel Netflix | Netflix Help Center",
        "label": "Netflix help",
        "groups": [
          {
            "steps": [
              "Go to the \"Cancel Membership\" page (you may need to sign in if you haven’t already).",
              "Select Pause for 1 Month."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "notion",
    "procedure": "cancel",
    "name": "Notion",
    "title": "Cancel Notion",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://www.notion.com/help/upgrade-or-downgrade-your-plan",
        "title": "Notion help",
        "label": "Notion help",
        "groups": [
          {
            "steps": [
              "In your sidebar, click Settings → Billing → Change plan.",
              "Select the plan you want to change to, then click Continue.",
              "Provide some feedback for us, then click Downgrade.",
              "You’ll receive confirmation of your downgrade, and see when your current plan ends."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "notion",
    "procedure": "downgrade",
    "name": "Notion",
    "title": "Downgrade Notion",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://www.notion.com/help/upgrade-or-downgrade-your-plan",
        "title": "Notion help",
        "label": "Notion help",
        "groups": [
          {
            "steps": [
              "In your sidebar, click Settings → Billing → Change plan.",
              "Select the plan you want to change to, then click Continue.",
              "Provide some feedback for us, then click Downgrade.",
              "You’ll receive confirmation of your downgrade, and see when your current plan ends."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "onepassword",
    "procedure": "cancel",
    "name": "1Password",
    "title": "Cancel 1Password",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.1password.com/manage-subscription/",
        "title": "Manage your 1Password subscription on 1Password.com | 1Password Support",
        "label": "1Password help",
        "groups": [
          {
            "steps": [
              "Sign in to your account on 1Password.com.",
              "Select \"Billing\" in the sidebar.",
              "Select \"Cancel subscription\" and follow the onscreen instructions. You may need to scroll down to see this button."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "onepassword",
    "procedure": "downgrade",
    "name": "1Password",
    "title": "Downgrade 1Password",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.1password.com/saas-manager-recover-or-downgrade-individual-app-licenses/",
        "title": "Recover or downgrade individual app licenses | 1Password Support",
        "label": "1Password help",
        "groups": [
          {
            "steps": [
              "From the \"App catalog\", open the relevant app.",
              "Open the \"Accounts\" tab. The app accounts are listed.",
              "Select the context menu on an account row, or use the checkboxes to select multiple accounts.",
              "When you&rsquo;re ready, select the button to confirm that you want to change the account&rsquo;s license or suspend, deactivate or delete the account(s) from the app."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "pipedrive",
    "procedure": "cancel",
    "name": "Pipedrive",
    "title": "Cancel Pipedrive",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.pipedrive.com/en/article/how-can-i-cancel-my-paid-pipedrive-account",
        "title": "Pipedrive help",
        "label": "Pipedrive help",
        "groups": [
          {
            "steps": [
              "The first step lets you review the data in your account and the features it comes with.",
              "Then, click \"“Continue to cancel”\".",
              "Click \"“Chat now”\" and you‘ll be redirected to our help chat, with the reason you chose for cancelling your account pre-filled in the text box."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "pipedrive",
    "procedure": "downgrade",
    "name": "Pipedrive",
    "title": "Downgrade Pipedrive",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.pipedrive.com/en/article/how-can-i-cancel-my-paid-pipedrive-account",
        "title": "Pipedrive help",
        "label": "Pipedrive help",
        "groups": [
          {
            "steps": [
              "The first step lets you review the data in your account and the features it comes with.",
              "Then, click \"“Continue to cancel”\".",
              "Click \"“Chat now”\" and you‘ll be redirected to our help chat, with the reason you chose for cancelling your account pre-filled in the text box."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "sentry",
    "procedure": "cancel",
    "name": "Sentry",
    "title": "Cancel Sentry",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://docs.sentry.io/pricing/",
        "title": "Pricing & Billing | Sentry Docs",
        "label": "Sentry help",
        "groups": [
          {
            "steps": [
              "Transaction-Based profiling is billed under either UI or Continuous Profile Hours, by extracting the duration from the samples that make up the profile.",
              "You can see how you're using Seer and manage your usage by going to the stats page and selecting the Issue Fixes or Issue Scans categories, and updating the automation settings for when to run Seer in project sett"
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "sentry",
    "procedure": "downgrade",
    "name": "Sentry",
    "title": "Downgrade Sentry",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://docs.sentry.io/pricing/quotas/manage-event-stream-guide/",
        "title": "Manage Your Error Quota | Sentry Docs",
        "label": "Sentry help",
        "groups": [
          {
            "steps": [
              "Go to your project's \"Client Keys (DSN)\" settings and open the project DSN key configuration by clicking \"Configure\".",
              "Based on the rate, choose a \"daily\" maximum value or ceiling. In this example, we calculated a daily maximum of approximately 35K, which is around 1458 events an \"hour\", or about 24 events a \"minute\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "shopify",
    "procedure": "cancel",
    "name": "Shopify",
    "title": "Cancel Shopify",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://help.shopify.com/en/manual/your-account/manage-orgs-and-stores/manage-pricing-plan/deactivate-store",
        "title": "Shopify Help Center | Deactivating and reactivating your Shopify store",
        "label": "Shopify help",
        "groups": [
          {
            "steps": [
              "From your Shopify admin, go to \"Settings\" > \"Plan\".",
              "Click one of the following based on your plan: If your store is in the free trial period, then click \"Cancel trial\".",
              "If applicable, then review the options to downgrade your subscription plan or start a new store.",
              "Review the Shopify domains that you have to avoid renewal fees and \"transfer the domain\", if needed, and review the pending charges.",
              "Select a reason for the deactivation.",
              "Click \"Continue\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "slack",
    "procedure": "cancel",
    "name": "Slack",
    "title": "Cancel Slack",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://slack.com/help/articles/48764458651795-Change-or-cancel-your-paid-Slack-plan",
        "title": "Change or cancel your paid Slack plan | Slack",
        "label": "Slack help",
        "groups": [
          {
            "steps": [
              "From your desktop, click \"Admin\" in the sidebar. If you don’t see this option, click your \"workspace name\" to access workspace settings instead.",
              "Select \"Manage billing\" from the menu.",
              "From the \"Overview\" tab, select \"Change plan details\".",
              "Select \"Downgrade to Free\" and decide whether your plan change will take effect immediately or on your next renewal date.",
              "Click \"Continue to Checkout\".",
              "Review the downgrade details, then click \"Downgrade Slack\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "slack",
    "procedure": "downgrade",
    "name": "Slack",
    "title": "Downgrade Slack",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://slack.com/help/articles/48764458651795-Change-or-cancel-your-paid-Slack-plan",
        "title": "Change or cancel your paid Slack plan | Slack",
        "label": "Slack help",
        "groups": [
          {
            "steps": [
              "From your desktop, click \"Admin\" in the sidebar. If you don’t see this option, click your \"workspace name\" to access workspace settings instead.",
              "Select \"Manage billing\" from the menu.",
              "From the \"Overview\" tab, select \"Change plan details\".",
              "Select \"Downgrade to Pro\", choose a billing cycle, and whether your plan change will take effect immediately or on your next renewal date.",
              "Click \"Start Downgrade\".",
              "Review the downgrade details, then click \"Continue\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "spotify",
    "procedure": "cancel",
    "name": "Spotify",
    "title": "Cancel Spotify",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.spotify.com/us/article/cancel-premium/",
        "title": "Spotify",
        "label": "Spotify help",
        "groups": [
          {
            "steps": [
              "Go to \"Manage your plan\".",
              "Select \"Cancel subscription\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "squarespace",
    "procedure": "downgrade",
    "name": "Squarespace",
    "title": "Downgrade Squarespace",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.squarespace.com/hc/en-us/articles/205826008-Change-your-site-s-billing-plan-and-cycle",
        "title": "Change your site’s billing plan and cycle – Squarespace Help Center",
        "label": "Squarespace help",
        "groups": [
          {
            "steps": [
              "Review your payment method and \"update your card on file\".",
              "Open your Account Dashboard, then click your site.",
              "Open the \"Billing panel\" and click \"Subscriptions\".",
              "Under \"Subscriptions\", click \"Website\" or \"Squarespace,\" depending on your plan.",
              "Under \"Subscription Plan\", click \"Change\".",
              "Choose a new plan, or keep your current one. Learn more about \"our billing plans and choosing the right one\" for you."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "teams",
    "procedure": "cancel",
    "name": "Microsoft Teams",
    "title": "Cancel Microsoft Teams",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.microsoft.com/en-us/accounts-billing/subscriptions/cancel-your-microsoft-subscription",
        "title": "Cancel your Microsoft subscription | Microsoft Support",
        "label": "Microsoft Teams help",
        "groups": [
          {
            "steps": [
              "Go to \"Subscriptions\" and sign in with the Microsoft account you used to purchase your subscription. It's important to use that account.",
              "Find your subscription and select \"Manage\".",
              "On the next page, select \"Cancel\" (or it might say \"Upgrade or Cancel\", depending on your subscription type).",
              "Scroll through and follow the instructions on the page to proceed with cancellation. To view our complete cancellation policy, see \"Microsoft Store Terms of Sale\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "teams",
    "procedure": "downgrade",
    "name": "Microsoft Teams",
    "title": "Downgrade Microsoft Teams",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://learn.microsoft.com/en-us/answers/questions/5812923/downgrade-subscription",
        "title": "Downgrade subscription - Microsoft Q&A",
        "label": "Microsoft Teams help",
        "groups": [
          {
            "steps": [
              "Find the Microsoft 365 Family subscription and select \"Manage\".",
              "Select \"Cancel subscription\".",
              "On the \"Cancel\" page, choose the Microsoft 365 subscription with fewer features (Microsoft 365 Personal) that works for your needs.",
              "Enter the new Microsoft 365 Personal product key.",
              "When prompted, choose the option to switch to the new subscription."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "windows",
    "procedure": "notifications-change",
    "name": "Windows",
    "title": "Change notification settings on Windows",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.microsoft.com/en-us/windows/experience/notifications-and-do-not-disturb-in-windows",
        "title": "Notifications and Do Not Disturb in Windows | Microsoft Support",
        "label": "Windows help",
        "groups": [
          {
            "steps": [
              "Select Start > Settings > System > Notifications. Open Notifications settings",
              "Select the app under \"Notifications from apps and other senders\".",
              "Show notification banners: enable or disable pop-up banners for notifications",
              "Show notifications in notification center: choose whether notifications should appear in the notification center",
              "Play a sound: toggle the sound for incoming notifications"
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "workspace",
    "procedure": "cancel",
    "name": "Google Workspace",
    "title": "Cancel Google Workspace",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/google-workspace-individual/answer/10758208?hl=en",
        "title": "Cancel your Google Workspace Individual subscription - Google Workspace Individual Help",
        "label": "Google Workspace help",
        "groups": [
          {
            "steps": [
              "On your computer, go to \"manage your account\".",
              "Under \"Upcoming Payment,\" click \"Cancel subscription\".",
              "Click \"Finalize cancellation\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "workspace",
    "procedure": "downgrade",
    "name": "Google Workspace",
    "title": "Downgrade Google Workspace",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://knowledge.workspace.google.com/reseller/workspace/orders/upgrade-or-downgrade-google-workspace-editions",
        "title": "Upgrade or downgrade Google Workspace editions | Partner Sales Console for Resellers | Google Workspace Help",
        "label": "Google Workspace help",
        "groups": [
          {
            "steps": [
              "Sign in to the \"Partner Sales Console\".",
              "Click the customer that's switching editions.",
              "Click their current Google Workspace subscription click \"Upgrade\" or \"Downgrade\".",
              "For \"Available SKUs\", choose an edition and click \"Select\".",
              "Follow the prompts to select a payment plan and confirm the change of editions."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "youtube",
    "procedure": "cancel",
    "name": "YouTube Premium",
    "title": "Cancel YouTube Premium",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/youtube/answer/6308278?hl=en&co=GENIE.Platform%3DDesktop",
        "title": "Cancel YouTube Premium or YouTube Music Premium - Computer - YouTube Help",
        "label": "Computer",
        "groups": [
          {
            "label": "Computer",
            "steps": [
              "Go to \"youtube.com/paid_memberships\".",
              "Click \"Manage membership\".",
              "Click Deactivate.",
              "Click \"Continue\" to cancel.",
              "Select your reason for canceling and then click \"next\".",
              "Click \"Yes, cancel\"."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/youtube/answer/6308278?hl=en&co=GENIE.Platform%3DAndroid",
        "title": "Cancel YouTube Premium or YouTube Music Premium - Android phone & tablet - YouTube Help",
        "label": "YouTube Premium help",
        "groups": [
          {
            "label": "Android",
            "steps": [
              "Tap your profile picture \"Paid memberships\".",
              "Tap on the membership you want to cancel.",
              "Tap \"Continue\" to cancel.",
              "Select your reason for canceling and tap \"Next\".",
              "Tap \"Yes, cancel\"."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/youtube/answer/6308278?hl=en&co=GENIE.Platform%3DiOS",
        "title": "Cancel YouTube Premium or YouTube Music Premium - iPhone & iPad - YouTube Help",
        "label": "iPhone",
        "groups": [
          {
            "label": "iPhone",
            "steps": [
              "Tap Settings \"Purchases and memberships\".",
              "Tap on the membership you want to cancel.",
              "Tap \"Manage Apple Subscriptions\".",
              "Tap on your membership.",
              "Tap \"Cancel\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "youtube",
    "procedure": "downgrade",
    "name": "YouTube Premium",
    "title": "Downgrade YouTube Premium",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.google.com/youtube/answer/7548835?hl=en&co=GENIE.Platform%3DDesktop",
        "title": "Change or upgrade your YouTube Premium or YouTube Music Premium membership - Computer - YouTube Help",
        "label": "Computer",
        "groups": [
          {
            "label": "Computer",
            "steps": [
              "Go to \"https://www.youtube.com/paid_memberships\".",
              "Click Manage membership."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/youtube/answer/7548835?hl=en&co=GENIE.Platform%3DAndroid",
        "title": "Change or upgrade your YouTube Premium or YouTube Music Premium membership - Android phone & tablet - YouTube Help",
        "label": "YouTube Premium help",
        "groups": [
          {
            "label": "Android",
            "steps": [
              "Sign in to your YouTube Music Premium account.",
              "Go to \"music.youtube.com/paid_memberships\" \"Offers from YouTube\".",
              "Under Premium, click \"Learn More\"."
            ]
          }
        ]
      },
      {
        "url": "https://support.google.com/youtube/answer/7548835?hl=en&co=GENIE.Platform%3DiOS",
        "title": "Change or upgrade your YouTube Premium or YouTube Music Premium membership - iPhone & iPad - YouTube Help",
        "label": "iPhone",
        "groups": [
          {
            "label": "iPhone",
            "steps": [
              "Sign in to your YouTube Music Premium account.",
              "Go to \"music.youtube.com/paid_memberships\" \"Offers from YouTube\".",
              "Under Premium, click \"Learn More\"."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "zendesk",
    "procedure": "cancel",
    "name": "Zendesk",
    "title": "Cancel Zendesk",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.zendesk.com/hc/en-us/articles/4408883572250-How-do-I-cancel-my-account",
        "title": "How do I cancel my account? – Zendesk help",
        "label": "Zendesk help",
        "groups": [
          {
            "steps": [
              "In \"Admin Center\", click \"Account\" in the sidebar, then select \"Billing > Subscription\".",
              "Start the cancellation: For newer accounts, click \"Manage\" to manage your subscription, then click \"Remove products or cancel account\" at the bottom of the Manage subscription page.",
              "For legacy accounts, click \"Cancellations\" at the bottom of the Subscription page. You don’t need to click \"Manage\" first to see the \"Cancellations\" link.",
              "At the bottom of the page, click \"Cancel account\". A message appears asking you to confirm the cancellation and tells you when the cancellation will take effect.",
              "Click \"Cancel account\" to confirm the cancellation. A cancellation survey appears.",
              "Select the reason you’re canceling, then confirm the cancellation."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "zendesk",
    "procedure": "downgrade",
    "name": "Zendesk",
    "title": "Downgrade Zendesk",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://support.zendesk.com/hc/en-us/articles/4408827607962-How-do-I-update-my-subscription",
        "title": "How do I update my subscription? – Zendesk help",
        "label": "Zendesk help",
        "groups": [
          {
            "steps": [
              "In Admin Center, go to Billing > Subscription",
              "Click Request subscription change"
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "zoho",
    "procedure": "cancel",
    "name": "Zoho CRM",
    "title": "Cancel Zoho CRM",
    "read": "2026-12-06",
    "sources": [
      {
        "url": "https://www.zoho.com/store/customer/cancel-subscription.html",
        "title": "Cancel Subscription",
        "label": "Zoho CRM help",
        "groups": [
          {
            "steps": [
              "Access the Manage Subscription Page - Navigate to the Manage Subscription section in the product you wanted to cancel the subscription for.",
              "Click Change Plan - Click on the change plan option to view the plan page.",
              "Click Cancel Subscription - Scroll to the bottom of the page and select the Cancel Subscription button."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "ghost",
    "procedure": "cancel",
    "name": "Ghost",
    "title": "Cancel Ghost",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://ghost.org/help/manage-your-subscription/",
        "title": "Manage your subscription",
        "label": "Ghost help",
        "groups": [
          {
            "steps": [
              "To cancel your subscription, log in to Ghost Admin as the site owner and go to Ghost(Pro) → Billing.",
              "From there, click the red Cancel account link at the bottom of your billing settings."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "framer",
    "procedure": "cancel",
    "name": "Framer",
    "title": "Cancel Framer",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://www.framer.com/help/articles/subscriptions-and-charges/",
        "title": "Subscriptions and charges",
        "label": "Framer help",
        "groups": [
          {
            "steps": [
              "To cancel a Site plan: Open the project.",
              "Go to Settings.",
              "Open the Plans tab.",
              "Select Cancel Plan."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "beehiiv",
    "procedure": "cancel",
    "name": "beehiiv",
    "title": "Cancel beehiiv",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://www.beehiiv.com/support/article/32057514798231-how-to-delete-your-beehiiv-account",
        "title": "How to delete your beehiiv account",
        "label": "beehiiv help",
        "groups": [
          {
            "steps": [
              "If you are on a paid plan, as an alternative to deleting your account, you always have the option to downgrade your account to our free plan.",
              "Click on your profile icon in the top-right corner of your account, then select your account name.",
              "On the Settings page, select Account security from the left-hand menu.",
              "Once all workspaces have been deleted or transferred, the Account Profile Deletion prompt will give you the option to click Delete Account."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "zoom",
    "procedure": "cancel",
    "name": "Zoom",
    "title": "Cancel Zoom",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0066687",
        "title": "Canceling your Zoom subscription",
        "label": "Zoom help",
        "groups": [
          {
            "steps": [
              "Sign in to the Zoom web portal as an account owner, admin, or user that has a custom role with billing privileges.",
              "In the top-right corner, click your profile picture or initials, then click Plans and billing.",
              "Locate the plan you want to cancel, then click Cancel Plan.",
              "Confirm the cancellation."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "webflow",
    "procedure": "cancel",
    "name": "Webflow",
    "title": "Cancel Webflow",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://help.webflow.com/hc/en-us/articles/33961220482707-Downgrade-or-cancel-your-Site-plan",
        "title": "Downgrade or cancel your Site plan",
        "label": "Webflow help",
        "groups": [
          {
            "steps": [
              "To cancel at the end of your current billing period:",
              "Go to Site settings Plans Website tab",
              "Choose Downgrade to Starter",
              "Click Downgrade to Starter"
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "canva",
    "procedure": "cancel",
    "name": "Canva",
    "title": "Cancel Canva",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://www.canva.com/help/cancel-canva-plan/",
        "title": "Cancel a Canva plan",
        "label": "Canva help",
        "groups": [
          {
            "steps": [
              "From the homepage, select your account profile to open the menu.",
              "Select Settings.",
              "Select Billing.",
              "Under your plan, select Cancel plan.",
              "Follow the on-screen prompts to confirm your cancellation."
            ]
          }
        ]
      }
    ]
  },
  {
    "product": "linkedin",
    "procedure": "cancel",
    "name": "LinkedIn",
    "title": "Cancel LinkedIn Premium",
    "read": "2026-12-07",
    "sources": [
      {
        "url": "https://www.linkedin.com/help/linkedin/answer/a545578",
        "title": "Cancel LinkedIn Premium subscription",
        "label": "LinkedIn help",
        "groups": [
          {
            "steps": [
              "Click the Me icon at the top of your LinkedIn homepage.",
              "Select Premium features from the dropdown.",
              "Click Manage subscription on the left pane under Plan Details.",
              "Click Purchases on the left pane.",
              "Select your Active subscription.",
              "Click Confirm cancel to cancel your subscription."
            ]
          }
        ]
      }
    ]
  }
];
