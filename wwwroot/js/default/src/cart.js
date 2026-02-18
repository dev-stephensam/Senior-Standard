(function () {
    var cartTemplateUrl = $('#hdnTemplateUrl').val() || '';
    angular.module("River").requires.push('ui.router');
    angular.module('River')
        // .value("CartId",  cartId)
        .controller('CartController', CartController)
        .controller('CheckoutController', CheckoutController)
        .component('cart', {
            bindings: { cartData: '<' },
            templateUrl: cartTemplateUrl + 'cart.html',
            controller: CartController,
            controllerAs: '$ctrl'
        })
        .component('cartAddress', {
            bindings: {
                countriesUrl: '<',
                isAddressValid: '&'
            },
            templateUrl: cartTemplateUrl + 'address.html',
            controller: AddressController,
            controllerAs: '$ctrl'
        })
        .component('checkout', {
            bindings: { cartData: '<', paymentProviders: '<' },
            templateUrl: cartTemplateUrl + 'checkout.html',
            controller: CheckoutController,
            controllerAs: '$ctrl'
        })
        .factory('BillingAddressCheck', function () {
            var hasBillingAddress = false;

            return {
                hasBillingAddress: hasBillingAddress
            };
        })
        .run(function ($rootScope, $state) {
            $state.defaultErrorHandler(function (error) {
                if (error.detail === 'no cart') {
                    $state.go('cart');
                }
            });
        });

    CartController.$inject = ['CartService', '$timeout', '$state'];
    CheckoutController.$inject = ['CartService', 'CartDefaults', 'filterFilter', 'BillingAddressCheck', '$state', '$scope', '$stateParams', '$http'];
    AddressController.$inject = ['$scope', '$filter', 'AddressService', 'BillingAddressCheck'];

    function CartController(cartService, $timeout, $state) {
        var vm = this;
        vm.cartUpdating = false;
        vm.cartCurrency = $('input[id$=hdnCurrencySymbol]').val();
        vm.enableVouchers = $('input[id=hdnVouchers]').val();

        vm.cartChanged = cartChanged;
        vm.applyVoucher = applyVoucher;
        vm.deleteItem = deleteItem;
        vm.checkOut = checkOut;

        var notification = getUrlParameter("notification");
        if (notification) {
            alert(decodeURI(notification));
        }

        function reloadCart() {
            return cartService.getCart()
                .then(function (cart) {
                    angular.extend(vm.cartData, cart);
                });
        }

        function getUrlParameter(param, dummyPath) {
            var sPageURL = dummyPath || window.location.search.substring(1),
                sURLVariables = sPageURL.split(/[&||?]/),
                res;

            for (var i = 0; i < sURLVariables.length; i += 1) {
                var paramName = sURLVariables[i],
                    sParameterName = (paramName || '').split('=');

                if (sParameterName[0] === param) {
                    res = sParameterName[1];
                }
            }

            return res;
        }

        function cartChanged(item) {
            item.showSpinner = true;
            cartService.addItemsToCart([item], false)
                .then(reloadCart)
                .finally(function () {
                    item.showSpinner = false;
                });
        }

        function deleteItem(item, idx) {
            item.showSpinner = true;

            cartService.deleteItem(item)
                .then(function () {
                    vm.cartData.Items.splice(idx, 1);
                })
                .then(reloadCart)
                .finally(function () {
                    item.showSpinner = false;
                });
        }

        function applyVoucher() {
            showMessageOverlay("Applying voucher code...");
            cartService.applyVoucherCode(vm.voucherCode, vm.cartData.Id)
                .then(function (response) {
                    
                    vm.voucherResponse = response;
                   // location.reload(true);
                    return reloadCart();
                })
                .then(function () {
                    hideMessageOverlay();
                });
        }

        function checkOut() {
            showMessageOverlay("Loading...");
            $state.go('checkout', { cartData: vm.cartData });
        }
    }

    function CheckoutController(cartService, CartDefaults, filterFilter, billingAddressCheck, $state, $scope, $stateParams, $http) {
        var vm = this;
        vm.cartData = {};
        vm.cartCurrency = $('input[id$=hdnCurrencySymbol]').val();
        vm.payOnline = payOnline;
        vm.payDirectDebit = payDirectDebit;
        vm.payByInvoice = payByInvoice;
        vm.backToCart = backToCart;
        vm.zeroCartProcessor = zeroCartProcessor;
    

        vm.paymentProviders = {};

        function activate() {

            loadPaymentProviders().then(function () {
                hideMessageOverlay();
                getGlobalPayApi();
            });
        }
        	
        function getGlobalPayApi() {
            
            var url = "api/bira-payment/get-globalpay-api";
             return $http.get(url).then(function (status) {
                 vm.getGlobalPayApi = status.data;
            });


            
        }
        function zeroCartProcessor() {
            
            var url = "api/bira-payment/process-zero-payment?cartId=" + vm.cartData.Id;
            showMessageOverlay("Completing...");
            $http.get(url).then(function (status) {
                
                location.replace(status.data);
            });
        }

        function payOnline() {
            
            showMessageOverlay("Loading...");
            if (!billingAddressCheck.hasBillingAddress) {
                hideMessageOverlay();
                alert(
                    'You must fill in a billing address before you can proceed to the payment provider, please note that all the required fields must be filled in.');
                return;
            }
            

            var cartModel = vm.cartData.addresses.billingAddress;
            cartModel.Amount = vm.cartData.GrandTotal;
            cartModel.CartId = vm.cartData.Id;
            var sdkRequestEndpoint = "/api/bira-payment/GlobalPayRequestJson?cartModelString=" + JSON.stringify(cartModel);


            $.getJSON(sdkRequestEndpoint, function (jsonFromRequestEndpoint) {
                
                if (jsonFromRequestEndpoint == "") {
                    alert("An error occured while generating payment token, please try again later or contact Bira");
                    return;
                }
                var globalPayPaymentRequestObject = JSON.parse(jsonFromRequestEndpoint);
                var url = vm.getGlobalPayApi;
                RealexHpp.setHppUrl(url);
                RealexHpp.embedded.init("payButtonId", "paymentSection", "/Bespoke/Ecommerce/PaymentProviders/GlobalPay/GlobalPayCallback.aspx?cartId=" + vm.cartData.Id, globalPayPaymentRequestObject);
                //  $("#payButtonId").trigger("click");
            }).then(function () {
                vm.HideCart = 1;
                document.getElementById('payButtonId').click();
                hideMessageOverlay();
            })
           
        }

        function payDirectDebit() {
            if (!billingAddressCheck.hasBillingAddress) {
                alert('You must fill in a billing address before you can proceed to the payment provider');
                return;
            }
            cartService.initiateDirectDebit();
        }

        function payByInvoice() {
            if (!billingAddressCheck.hasBillingAddress) {
                alert('You must fill in a billing address before you proceed, please note that all the required fields must be filled in.');
                return;
            }
            var invoicesInCart = filterFilter(vm.cartData.Items, { ItemTypeDescription: 'Invoice' });
            if (invoicesInCart.length > 0) {
                alert('You already have an invoice in your cart, you cannot pay an existing invoice by invoice.');
                return;
            }
            if (!vm.cartData.PONumber) {
                alert('Please enter a PO Number.');
                return;
            }
            showMessageOverlay();
            var model = {
                PONumber: vm.cartData.PONumber,
                CartId: CartDefaults.CartId,
                CartTotal: vm.cartData.GrandTotal,
                ItemIds: []
            };
            angular.forEach(vm.cartData.Items, function (item) {
                model.ItemIds.push(item.CartDetailId);
            });
            cartService.generateInvoice(model);
        }

        function backToCart() {
            $state.go('cart');
        }

        function reloadCart() {
            return cartService.getCart()
                .then(function (cart) {
                    if (cart.Items.length < 1) {
                        $state.go('cart');
                    }
                    vm.cartData = cart;
                });
        }

        function loadPaymentProviders() {
            return cartService.getAvailablePaymentProviders()
                .then(function (providers) {
                    vm.paymentProviders = providers;
                }, function () { alert('An unexpected error occurred'); });
        }

        activate();
    }

    function AddressController($scope, $filter, addressService, billingAddressCheck) {
        var vm = this;
        vm.searchAddress = {
            addresses: []
        };
        //vm.countries = [];
        vm.editBillingAddress = editBillingAddress;
        vm.editShippingAddress = editShippingAddress;
        vm.saveAddress = saveAddress;
        vm.cancel = cancel;
        vm.$onInit = activate;

        function activate() {
            loadCountries();
            loadCartAddresses();
        }

        function loadCountries() {
            addressService.getCountries(vm.countriesUrl)
                .then(function (data) {
                    vm.countries = data
                });

            if (!vm.counties) {
                addressService.getCounties()
                    .then(function (data) {
                        vm.counties = data;
                    });
            }

        }

        function loadCartAddresses() {
            addressService.getCartAddresses()
                .then(function (addresses) {
                    vm.billingAddress = addresses.billingAddress;
                    setCountry(vm.billingAddress);
                    vm.deliveryAddress = addresses.deliveryAddress;
                    if (vm.deliveryAddress)
                        setCountry(vm.deliveryAddress);
                    vm.useBilling = addresses.shipToBillingAddress;
                    vm.hasShipping = addresses.hasShipping;

                    if (vm.billingAddress.Address1 && vm.billingAddress.AddressPostcode) {
                        billingAddressCheck.hasBillingAddress = true;
                    }
                });
        }

        function setCountry(address) {
            if (!address.AddressCountryId) {
                address.CountryName = address.AddressCountry;
            } else {
                var foundCountry = $filter('filter')(vm.countries, function (value) {
                    return value.Id == address.AddressCountryId;
                });
                address.CountryName = foundCountry.length > 0 ? foundCountry[0].Name : '';
            }
        }

        function editBillingAddress() {
            vm.editingAddress = angular.extend({}, vm.billingAddress);
            var country = $filter('filter')(vm.countries, function (item) {
                return (vm.billingAddress && (item.id === vm.billingAddress.AddressCountryId || item.Id === vm.billingAddress.AddressCountryId));
            });
            if (country.length > 0) {
                vm.selectedCountry = country[0];
            }
            vm.searchAddress.postcode = ' ';
            if (vm.editBillingAddress) {
                vm.editingAddress.addressType = 'Billing';
            }
            vm.showModal = true;
        }

        function editShippingAddress() {
            vm.editingAddress = angular.extend({}, vm.deliveryAddress);
            var country = $filter('filter')(vm.countries, function (item) {
                return (vm.deliveryAddress && (item.id === vm.deliveryAddress.AddressCountryId || item.Id === vm.deliveryAddress.AddressCountryId));
            });
            if (country.length > 0) {
                vm.editingAddress.AddressCountry = country[0];
                vm.selectedCountry = country[0];
            }
            vm.searchAddress.postcode = ' ';
            if (vm.editingAddress) {
                vm.editingAddress.addressType = 'Delivery';
            }
            vm.showModal = true;
        }

        function saveAddress() {
            if (!vm.editingAddress.AddressCountry) {
                alert('Please select a country');
                return;
            }
            //if (!vm.editingAddress.AddressCounty) {
            //    alert('Please enter a county');
            //    return;
            //}
            addressService.updateAddress(vm.editingAddress)
                .then(loadCartAddresses).then(function () {
                    vm.showModal = false;
                });
        }

        function cancel() {
            vm.showModal = false;
            delete vm.editingAddress;
        }

        $scope.$watch(function () { return vm.selectedCountry }, function (val) {
            if (!vm.editingAddress) {
                return;
            }
            if (!val) {
                vm.editingAddress.AddressCountry = null;
                vm.editingAddress.AddressCountryId = null;
                return;
            }

            vm.editingAddress.AddressCountry = val.name || val.Name;
            vm.editingAddress.AddressCountryId = val.id || val.Id;
        });

        $scope.$watch(function () { return vm.searchAddress.selectedAddress }, function (val) {
            if (!val)
                return;

            angular.extend(vm.editingAddress, val);
            delete vm.searchAddress.selectedAddress;
            vm.searchAddress.addresses.length = 0;
        });

        //activate();
    }

    angular.module('River')
        .config(['$urlRouterProvider', '$stateProvider', '$locationProvider', function ($urlRouterProvider, $stateProvider, $locationProvider) {

            var cartState = {
                name: 'cart',
                url: '/',
                component: 'cart',
                resolve: {
                    cartData: function (CartService, CartDefaults) {
                        return CartService.getCart(CartDefaults.CartId);
                    }
                }
            };

            var checkoutState = {
                name: 'checkout',
                url: '/checkout',
                component: 'checkout',
                params: { cartData: null },
                resolve: {
                    paymentProviders: function (CartService) {
                        return CartService.getAvailablePaymentProviders();
                    },
                    cartData: function ($q, $stateParams) {
                        var def = $q.defer();
                        if (!$stateParams.cartData) {
                            def.reject('no cart');
                        }
                        else {
                            def.resolve($stateParams.cartData);
                        }
                        return def.promise;
                    }
                }
            };

            $stateProvider.state(cartState);
            $stateProvider.state(checkoutState);
            $urlRouterProvider.otherwise('/');
            $locationProvider.html5Mode({
                enabled: false,
                requireBase: false,
                rewriteLinks: false
            });
        }]);
})();