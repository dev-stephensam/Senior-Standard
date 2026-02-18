(function () {
    //angular.module("River").requires.push('ngFileUpload');
    //angular.module("River").requires.push('angularMoment');
    //angular.module("River").requires.push('isteven-multi-select');
    //angular.module("River").requires.push('checklist-model');
    //angular.module("River").requires.push('moment-picker');
    angular.module("River").requires.push('angularUtils.directives.dirPagination');
    //angular.module("River").requires.push('as.sortable');
    angular.module('River')
        .value('itemTypeDescriptions', {
            INVOICE: 'Invoice',
            RECEIVABLE: 'Receivable',
            MEMBERSHIPAPPLICATION: 'membership application'
        })
        .config(['$locationProvider', function ($locationProvider) {
            $locationProvider.html5Mode({
                enabled: true,
                requireBase: false,
                rewriteLinks: false
            });
        }]);
})();