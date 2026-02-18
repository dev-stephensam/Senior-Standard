//use for UA Property
var GoogleAnalyticsFunctions = {
    // Google Analytics - name prefixes.
    MEASUREMENT_ID: 'G-P7PHZ793Q8',

    sendCustomResultClickData: function (clickType) {
        try {
            var gaAnalyticsId = GoogleAnalyticsFunctions.MEASUREMENT_ID;
            if (typeof (gaAnalyticsId) === 'undefined') {
                return;
            }

            // Maps 'dimension5' to 'search_result_click'
            gtag('config', gaAnalyticsId, {
                'custom_map': { 'dimension5': 'search_result_click' }
            });

            // Sends the custom dimension to Google Analytics.
            gtag('event', 'search_result_click', { 'search_result_click': clickType });

        }
        catch (e) { }
    },

    sendActionEvents: function (event, category, device, page, label) {
        try {
            gtag('event', event, {
                'event_category': category,
                'event_device': device,
                'event_page': page,
                'event_label': label
            });
        }
        catch (e) { }
    },

    sendCustomSearchResultDataLMS: function (memberId) {
        try {
            var gaAnalyticsId = GoogleAnalyticsFunctions.MEASUREMENT_ID;
            if (typeof (gaAnalyticsId) === 'undefined') {
                return;
            }

            // Maps 'dimension5' to 'searchResults'
            gtag('config', gaAnalyticsId, {
                'custom_map': { 'dimension8': 'searchResultsLMS' }
            });

            // Sends the custom dimension to Google Analytics.
            gtag('event', 'searchResultsLMS', { 'searchResultsLMS': memberId });
        }
        catch (e) { }
    },

    sendCustomSearchResultDataWDS: function (externalId) {
        try {
            var gaAnalyticsId = GoogleAnalyticsFunctions.MEASUREMENT_ID;
            if (typeof (gaAnalyticsId) === 'undefined') {
                return;
            }

            // Maps 'dimension5' to 'searchResults'
            gtag('config', gaAnalyticsId, {
                'custom_map': { 'dimension7': 'searchResultsWDS' }
            });

            // Sends the custom dimension to Google Analytics.
            gtag('event', 'searchResultsWDS', { 'searchResultsWDS': externalId });
        }
        catch (e) { }
    },

};
