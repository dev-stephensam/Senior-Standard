(function () {
    angular.module('River', ['angularUtils.directives.dirPagination']).controller('invoicesDirectoryCtrl', invoicesDirectoryCtrl);
    invoicesDirectoryCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout'];

    function invoicesDirectoryCtrl($document, $q, $filter, $window, $scope, $http, $timeout) {
        var vm = this;
        vm.invoices = [];
        vm.unpaid = [];
        vm.payInvoice = payInvoice;
        var stripe = Stripe('pk_test_51IniweF7NTC5kED6pI2rZsurSRb1GGvM0g5gu1UsLPXCGrLnQJG1WVxO6lmwg2qHOZAPkwsn5cAuUq0TJluKVfhn00xhWNn93S');

        function activate() {
            showMessageOverlay('Loading Invoices...');
            getInvoices();
        }

        function getInvoices() {
            return $http.get('/api/pcazohobooks/invoices').then(function (response) {
                if (response.data) {
                    vm.invoices = response.data.invoices;
                    vm.unpaid = vm.invoices.filter((invoice) => invoice.status !== "paid");

                    var unpaidItems = 0,
                        upaidTotal = 0;

                    vm.unpaid.forEach((invoice) => {
                        invoice.status = "unpaid";
                        unpaidItems++;
                        upaidTotal += invoice.balance;
                    });
                    vm.unpaid.items = unpaidItems;
                    vm.unpaid.total = upaidTotal;

                    console.log('invoices', vm.invoices);
                }
            }).then(function () { hideMessageOverlay(); });
        }

        activate();

        //

        function payInvoice(invoice) {
            vm.SelectedPayments = null;
            vm.SelectedPayments = invoice;
            var payform = document.getElementById("payForm");
            payform.style.display = 'block';

            // Set up Stripe.js and Elements to use in checkout form
            var elements = stripe.elements();
            var style = {
                base: {
                    color: "#32325d",
                }
            };

            vm.cardElement = elements.create("card", { style: style, hidePostalCode: true });
            vm.cardElement.mount("#card-element");

            vm.cardElement.on('change', function (event) {

                let payBtn = document.getElementById('submit');
                let displayError = document.getElementById('card-errors');
                if (event.complete) {
                    // enable payment button
                    payBtn.removeAttribute('disabled');
                    displayError.textContent = "";

                } else if (event.error) {
                    // show validation to customer                   
                    displayError.textContent = event.error.message;
                    payBtn.disabled = true;
                }
            });
        }
    }
})();