(function () {
    angular.module("River").controller("outstandingBalanceController", outstandingBalanceController);

    outstandingBalanceController.$inject = ['$filter', '$window', 'CartService', 'itemTypeDescriptions', "$q", '$http', 'baseUrl'];

    function outstandingBalanceController($filter, $window, cartService, itemTypeDescriptions, $q, $http, baseUrl) {
        var vm = this;
        vm.balances = [];
        vm.invoices = [];
        vm.invoiceRequests = [];
        vm.selectedPayments = [];
        vm.selectTab = selectTab;
        vm.payInvoices = payInvoices;
        vm.payOnline = payOnline;
        vm.addToBalancesCart = addToBalancesCart;
        vm.generateInvoice = generateInvoice;
        vm.getInvoice = downloadInvoice;
        vm.selectedTab = 'payments';
        vm.selected = {};
        vm.AccountDetails = {};
        vm.SelectedPayments = null;
        vm.cardElement = null;
        var stripe = Stripe('pk_test_51IniweF7NTC5kED6pI2rZsurSRb1GGvM0g5gu1UsLPXCGrLnQJG1WVxO6lmwg2qHOZAPkwsn5cAuUq0TJluKVfhn00xhWNn93S');

        function activate() {
            showMessageOverlay('Loading outstanding balances...');
            getOutstandingPayments();
            getOutstandingInvoices();
        }

        function getOutstandingPayments() {
            $http.get('/api/pcazohobooks/invoices').then(function (response) {
                if (response.data) {
                    vm.balances.length = 0;
                    var unpaid = response.data.invoices.filter((invoice) => invoice.status !== "paid");

                    angular.extend(vm.balances, unpaid);
                    console.log('balances', vm.balances);
                }
            }).then(function () { hideMessageOverlay(); });
        }

        function getOutstandingInvoices() {
            $http.get('/api/pcazohobooks/invoices').then(function (response) {
                if (response.data) {
                    vm.invoices.length = 0;
                    var unpaid = response.data.invoices.filter((invoice) => invoice.status !== "paid");

                    angular.extend(vm.invoices, unpaid);

                    var invoiceItems = 0,
                        invoiceTotal = 0;

                    vm.invoices.forEach((invoice) => {
                        invoiceItems++;
                        invoiceTotal += invoice.total;
                    });
                    vm.balances.items = invoiceItems;
                    vm.balances.total = invoiceTotal;
                    console.log('invoices', vm.invoices);
                }
            }).then(function () { hideMessageOverlay(); });
        }

        function downloadInvoice(link) {
            if (link !== null) {
                var url = link;

                window.open(url, '_blank');
            }
            return;
        }


        function addToBalancesCart() {
            showMessageOverlay('Adding to cart...');
            var selectedPayments = $filter('filter')(vm.balances, { checked: true });
            if (selectedPayments.length === 0) {
                alert('Select at least one outstanding item to pay');
                return;
            }

            var cartItems = [];

            angular.forEach(selectedPayments, function (item, index) {
                cartItems.push(new CartItem(item.invoice_id, item.invoice_id || (index + 1), itemTypeDescriptions.RECEIVABLE, item.transaction_type, item.total, item.vat || 0, item.quantity || 1, item.shipping || 0, false));
            });
            cartService.addItemsToCart(cartItems);
        }

        function payOnline(selectedPayments) {
            vm.SelectedPayments = null;
            vm.SelectedPayments = selectedPayments;
            vm.SelectedInvNum = selectedPayments.invoice_number;
            vm.SelectedInvDue = selectedPayments.due_date;
            vm.SelectedAmount = selectedPayments.total;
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

        function payInvoices() {
            showMessageOverlay('Processing Payment...');

            stripe.createToken(vm.cardElement)
                .then(function (result) {
                    // Handle result.error or result.token
                    var def = $q.defer();
                    debugger;

                    if (result.error) {
                        // Show the errors on the form
                        hideMessageOverlay();
                        alert(result.error.message);

                    } else {
                        // response contains id and card, which contains additional card details
                        var token = result.token.id;

                        var checkoutModel = {
                            Invoice: vm.SelectedPayments,
                            StripeToken: token,
                            Items: []
                        };

                        $http.post(baseUrl + "pca-pay/invoice", checkoutModel)
                            .then(function (response) {
                                def.resolve(response);
                                var redir = response.data.redirectTo;
                                hideMessageOverlay();
                                window.location.href = redir;
                            }, function () {
                                def.resolve();
                            });

                        return def.promise;
                    }

                });
        }

        function post(path, params, method) {
            method = method || "post"; // Set method to post by default if not specified.

            // The rest of this code assumes you are not using a library.
            // It can be made less wordy if you use one.
            var form = document.createElement("form");
            form.setAttribute("method", method);
            form.setAttribute("action", path);

            for (var key in params) {
                if (params.hasOwnProperty(key)) {
                    var hiddenField = document.createElement("input");
                    hiddenField.setAttribute("type", "hidden");
                    hiddenField.setAttribute("name", key);
                    hiddenField.setAttribute("value", params[key]);
                    form.appendChild(hiddenField);
                }
            }

            document.body.appendChild(form);
            form.submit();
        }

        function generateInvoice(invoiceNumber) {
            $window.location.href = '/api/payments/generate/invoice/' + invoiceNumber;
        }

        function selectTab(tab) {
            vm.search = '';
            vm.selectedTab = tab;
        }

        activate();
    }

})();