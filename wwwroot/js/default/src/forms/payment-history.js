(function () {
    angular.module("River").controller("paymentHistoryController", paymentHistoryController);

    paymentHistoryController.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout'];

    function paymentHistoryController($document, $q, $filter, $window, $scope, $http, $timeout) {
        var vm = this;
        vm.payments = [];
        vm.GenerateReceipt = generateReceipt;

        function activate() {
            vm.loading = true;
            vm.payments.length = 0;
            showMessageOverlay('Loading Payments...');
            getPaymentHistory();

        }

        function getPaymentHistory() {
            $http.get('/api/pcazohobooks/payments').then(function (response) {
                if (response.data) {
                    angular.extend(vm.payments, response.data.customerpayments);
                    console.log(vm.payments);
                }
            }).then(function () { hideMessageOverlay(); });
        }

        function generateReceipt(paymentReference) {
            location.href = '/api/payments/generate/receipt/' + paymentReference;
        }

        activate();
    }

})();