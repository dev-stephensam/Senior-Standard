(function () {
    angular.module('River').factory('eventsService', eventService);
    eventService.$inject = ['$q', '$http', 'baseUrl'];

    function eventService($q, $http, baseUrl) {
        return {
            getUserEvents: getUserEvents,
            addItemsToCart: addItemsToCart
        };

        function getUserEvents() {
            return $http.get(baseUrl + 'pca-events/my-events')
                .then(function (response) {
                    return response.data;
                });
        }

        function addItemsToCart(bookings) {
            var def = $q.defer();
            var succeeded = [];
            var failed = [];
            var promises = [];
            angular.forEach(bookings, function (bookingRef) {
                var bookingId = parseInt(getBookingId(bookingRef));
                var promise = $http.post('/CoreCode/Modules/Content/Events2014/AjaxHandler.aspx/AddToCart?bookingId=' + bookingId, '{bookingId:' + bookingId + '}')
                    .then(function (response) {
                        succeeded.push(bookingRef);
                    }, function (err) {
                        failed.push(bookingRef);
                    });
                promises.push(promise);
            });

            $q.all(promises)
                .then(function () {
                    if (succeeded.length === bookings.length) {
                        def.resolve();
                    }
                    else if (failed.length > 0 && failed.length < bookings.length) {
                        def.resolve('The operation failed for at least one of the bookings. Please try again later.');
                    }
                    else if (failed.length === bookings.length) {
                        def.reject('The operation was not successful, please try again later');
                    }
                });

            return def.promise;

            function getBookingId(test) {
                const regex = /(B#)(\d+)$/g;
                var match = regex.exec(test);
                if (!match) {
                    const regex2 = /B(\d+)/g;
                    match = regex2.exec(test);
                }

                if (!match) {
                    return '';
                }
                var bookingPart = match[match.length - 1];

                return bookingPart;
            }
        }
    }

})();